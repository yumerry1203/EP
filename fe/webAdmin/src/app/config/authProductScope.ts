import { env } from '@/shared/config/env'

/**
 * webAdmin **제품 인증 범위** (이 패키지가 전제로 두는 것)
 *
 * - **포함**: 동일 origin 브라우저(다 탭), Gateway `/{clientType}/...` 중 **`web`** 경로, `localStorage`·refresh·SSE(알림) 등
 * - **제외(당분간 전혀 고려하지 않음)**: RN 앱·`clientType: app` 클라이언트, 앱 전용 heartbeat/기기 정책
 *
 * 공용 `@repo/api`는 `web`/`app` URL을 모두 다룰 수 있으나, **이 앱**의 설계·문서·E2E는 **브라우저 `web`만** 대상이다.
 */
export const WEBADMIN_AUTH_PRODUCT_SCOPE = 'web-browser-only' as const

/**
 * Gateway `clientType` — **항상 `web`**
 *
 * `VITE_APP_PLATFORM`은 **이 값을 바꾸지 않는다**. 잘못 `app`으로 두면 개발 시 경고만 난다 (`warnIfWebAdminPlatformIsNotWeb`).
 */
export const WEBADMIN_GATEWAY_CLIENT_TYPE = 'web' as const

/** `VITE_APP_PLATFORM=app` 으로 webAdmin을 띄우는 실수를 개발 시 한 번 짚는다. */
export const warnIfWebAdminPlatformIsNotWeb = (platform: 'web' | 'app'): void => {
  if (platform === 'web') return
  if (env.DEV) {
    console.warn(
      `[webAdmin] 이 패키지는 브라우저·clientType \`web\`만 범위입니다. VITE_APP_PLATFORM=${String(platform)}. RN 앱은 별도 클라이언트·문서. (${WEBADMIN_AUTH_PRODUCT_SCOPE})`
    )
  }
}
