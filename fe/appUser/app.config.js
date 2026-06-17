/**
 * Expo Dynamic Config (standalone — app.json 없이 동작)
 *
 * SDK 49+: .env / .env.local 자동 로드 → process.env.* 접근 가능.
 * EAS 빌드 시 eas.json env 블록이 process.env.* 에 주입됨.
 *
 * 로컬 mock 서버 테스트:
 *   fe/appUser/.env.local 에 API_BASE_URL=http://<laptop-IP>:3001 작성 후 Metro 재시작.
 */

const fs = require('node:fs')
const path = require('node:path')

const PRETENDARD_FONTS = [
  './assets/fonts/Pretendard-Thin.ttf',
  './assets/fonts/Pretendard-ExtraLight.ttf',
  './assets/fonts/Pretendard-Light.ttf',
  './assets/fonts/Pretendard-Regular.ttf',
  './assets/fonts/Pretendard-Medium.ttf',
  './assets/fonts/Pretendard-SemiBold.ttf',
  './assets/fonts/Pretendard-Bold.ttf',
  './assets/fonts/Pretendard-ExtraBold.ttf',
  './assets/fonts/Pretendard-Black.ttf',
]

/**
 * production 프로파일에서만 HTTPS 강제 (보안).
 * development / preview 에서는 cleartext HTTP 허용.
 */
const isProduction = process.env.EAS_BUILD_PROFILE === 'production'
const googleServicesPlist = './GoogleService-Info.plist'
const googleServicesJson = './google-services.json'
const hasLocalFile = (filePath) => fs.existsSync(path.resolve(__dirname, filePath))

// Firebase 설정 파일 경로 — EAS 클라우드(파일 시크릿 env 주입) + 로컬 bare 빌드(파일 존재) 동시 지원.
// 1) EAS: GOOGLE_SERVICES_* env(파일 타입 시크릿)가 빌드 머신 경로를 주입 → 그대로 사용
// 2) 로컬: env 없음 + 파일 실제 존재 → 로컬 경로 사용
// 3) 둘 다 없음: undefined → app config 에서 키 생략(빌드 실패 방지)
const iosGoogleServices =
  process.env.GOOGLE_SERVICES_INFO_PLIST ??
  (hasLocalFile(googleServicesPlist) ? googleServicesPlist : undefined)
const androidGoogleServices =
  process.env.GOOGLE_SERVICES_JSON ?? (hasLocalFile(googleServicesJson) ? googleServicesJson : undefined)

/**
 * Google Maps — 네이티브 SDK 키(EAS/로컬 prebuild 시 주입).
 * - Android: Maps SDK for Android + 패키지명·SHA-1 제한
 * - iOS: Maps SDK for iOS + 번들 ID 제한
 */


/** @type {import('@expo/config').ConfigContext} */
module.exports = ({ config }) => ({
  ...config,
  /** 런처·설정에 보이는 앱 이름 (한글) — slug/scheme/번들 ID는 기존 식별자 유지 */
  name: '모꼬지',
  slug: 'moggoji',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'moggoji',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: 'kr.co.moggoji.app',
    supportsTablet: false,
    ...(iosGoogleServices && { googleServicesFile: iosGoogleServices }),
    infoPlist: {
      CFBundleDisplayName: '모꼬지',
      ITSAppUsesNonExemptEncryption: false,
      // 개발/preview 빌드에서만 HTTP 허용 (로컬 개발 서버 접근)
      ...(!isProduction && {
        NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
      }),
    },
  },
  android: {
    package: 'kr.co.moggoji.app',
    ...(androidGoogleServices && { googleServicesFile: androidGoogleServices }),
    // AD_ID: 모꼬지는 광고를 노출하지 않아 광고 ID 미사용(Play Console 선언과 일치).
    // Firebase/GMS(play-services-measurement)가 병합 단계에서 자동 주입하는 권한을 제거한다.
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW', 'com.google.android.gms.permission.AD_ID'],
    // 클라우드 자동백업 비활성 — AsyncStorage(deviceId 폴백·온보딩 플래그)의 기기간 복원/연속성 차단.
    // 토큰은 Keystore(SecureStore)라 원래 백업 대상 아님. 키체인 THIS_DEVICE_ONLY 방침과 정렬.
    allowBackup: false,
    adaptiveIcon: {
      foregroundImage: './assets/images/icon.png',
      backgroundColor: '#FFFFFF',
    },
    // edgeToEdgeEnabled 미설정: Expo Router 55 required dep `react-native-is-edge-to-edge` 가
    // edge-to-edge 모드를 관리하며, app.config.js에서 중복 활성화하면 시스템 UI 인셋이
    // 이중 적용되어 레이아웃 오작동이 발생함 (RN 0.83 New Architecture 환경).
    predictiveBackGestureEnabled: false,
    ...(!isProduction && { usesCleartextTraffic: true }),
  },
  plugins: [
    '@react-native-firebase/app',
    '@react-native-firebase/messaging',
    ['expo-build-properties', { ios: { useFrameworks: 'static' } }],
    './plugins/with-rnfb-modular-headers',
    './plugins/with-android-signing',
    'expo-router',
    'expo-web-browser',
    'expo-secure-store',
    ['expo-updates', { username: 'fingate-platform' }],
    ['expo-font', { fonts: PRETENDARD_FONTS }],
    [
      'expo-location',
      {
        locationWhenInUsePermission: '행사 세부 일정의 위치 정보를 지도로 확인하기 위해 위치 권한이 필요합니다.',
      },
    ],
    // 알림 권한 — iOS/Android 시스템 모달
    // 사전 안내는 PermissionGuidePage(APP_CM_0201_G)에서 제공.
    'expo-notifications',
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '',
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_API_KEY ?? '',
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/images/icon.png',
        // native: iOS LaunchScreen 스토리보드 기준 스케일. 소형·대형 기기 레이아웃 차이는 EAS preview 빌드에서 확인 권장.
        resizeMode: 'native',
        backgroundColor: '#FFFFFF',
      },
    ],
  ],
  experiments: {
    // @expo/cli 55.0.24 ↔ @expo/router-server 55.0.16 콜백 시그니처 불일치로
    // 파일 변경 시 path.relative TypeError 가 dev server 를 죽임. 패치 나올 때까지 비활성.
    //
    // @todo [EXPO-ROUTER-BUG] 패치 추적 필요 — 복구 시 router.push 호출부 타입 안전성 회복.
    //   - 비활성 동안 `router.push(toHref(...))` 컨벤션을 강제해 `as any` / `as Href` 차단 (`@/shared/lib/router`).
    //   - 복구 후: `pnpm -F appUser type-check` 통과 확인하고 본 플래그를 `true` 로 되돌릴 것.
    typedRoutes: false,
  },
  extra: {
    // 런타임 환경 변수 (Constants.expoConfig?.extra.*)
    API_BASE_URL: process.env.API_BASE_URL ?? 'https://eventflow-gw-dev.fingate.kr',
    SYSTEM_CODE: process.env.SYSTEM_CODE ?? 'MOGGOJI',
    APP_PLATFORM: process.env.EXPO_PUBLIC_APP_PLATFORM ?? 'app',
    /**
     * Geocoding API — JS에서 주소→좌표 `fetch`용 (`ENV.GOOGLE_MAPS_GEOCODING_API_KEY`).
     * ⚠️ 네이티브 SDK 키(GOOGLE_MAPS_ANDROID/IOS_API_KEY)를 여기 두지 말 것 — `extra` 는 JS 번들에
     *    임베드돼 추출 가능하므로, 번들ID/SHA-1 로 제한되는 네이티브 키가 노출되면 그 제한이 무력화된다.
     *    fetch 전용 geocoding 키만 사용(번들 노출 전제 → Cloud Console 에서 API 스코프+쿼터로 통제).
     */
    GOOGLE_MAPS_GEOCODING_API_KEY:
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_GEOCODING_API_KEY ??
      process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ??
      '',
    router: { origin: false },
    eas: { projectId: '2ab975f4-29c8-434a-8623-09c3a28808d2' },
  },
  owner: 'fingate-platform',
  runtimeVersion: { policy: 'appVersion' },
  updates: {
    url: 'https://u.expo.dev/2ab975f4-29c8-434a-8623-09c3a28808d2',
    fallbackToCacheTimeout: 3000,
  },
})
