# Google Play Console & Google Cloud 계정 설정 가이드

> FCM·`features/notification` 구현 서술은 현재 레포 구조와 일치한다고 가정한다. 불일치 시 `appUser/src`를 본다.

> 대상: Android 배포를 처음 담당하는 팀원 또는 리드

---

## 목차

1. [Google Play Console 등록](#1-google-play-console-등록)
2. [앱 생성](#2-앱-생성)
3. [Android Keystore 관리](#3-android-keystore-관리)
4. [Google Play 서비스 계정 생성 (eas submit 자동화용)](#4-google-play-서비스-계정-생성-eas-submit-자동화용)
5. [eas submit 자동 제출](#5-eas-submit-자동-제출)
6. [Google Cloud FCM 설정 (푸시 알림)](#6-google-cloud-fcm-설정-푸시-알림)
7. [내부 배포에서 공개 배포까지](#7-내부-배포에서-공개-배포까지)

---

## 1. Google Play Console 등록

Android 앱을 Google Play에 배포하려면 Google Play Console 개발자 계정이 필요하다. 등록비는 **$25 일회성**이다 (Apple과 달리 연간 갱신 없음).

**등록 단계**:

1. https://play.google.com/console 접속
2. Google 계정으로 로그인 (법인이면 법인 전용 Google Workspace 계정 권장)
3. `시작하기` 클릭
4. 개발자 정보 입력:
   - **개발자 이름**: 앱에 표시될 퍼블리셔 이름 (예: Fingate Platform)
   - **이메일**: 스토어 관련 알림을 받을 주소
   - **연락처 전화번호**
5. $25 결제 (신용카드)
6. 결제 완료 후 **즉시 사용 가능** (Apple과 달리 대기 시간 없음)

---

## 2. 앱 생성

1. Google Play Console → `홈` → `앱 만들기` 클릭
2. 입력:
   - **앱 이름**: `모꼬지`
   - **기본 언어**: 한국어 (ko-KR)
   - **앱 또는 게임**: 앱
   - **유료 또는 무료**: 무료
3. Google Play 개발자 프로그램 정책 동의
4. `앱 만들기` 클릭

**패키지명 설정 주의**: 패키지명(`kr.co.moggoji.app`)은 **첫 앱 업로드 시 자동으로 결정**된다. 이후 변경 불가능하다. `fe/appUser/app.config.js`의 `android.package`가 `kr.co.moggoji.app`으로 설정되어 있으니 별도 입력할 필요 없다.

---

## 3. Android Keystore 관리

Android 앱은 배포 시 **Keystore로 서명**해야 한다. 동일한 Keystore로 서명해야만 앱을 업데이트할 수 있다.

**경고**: Keystore를 분실하면 기존 앱을 업데이트할 수 없다. 새 패키지명으로 재출시해야 한다.

### EAS 자동 관리 (강력 권장)

```bash
cd fe/appUser

# Android 첫 빌드 시 Keystore 자동 생성 및 EAS 서버에 암호화 저장
eas build --profile production --platform android

# 자격증명 확인
eas credentials --platform android
```

### Keystore 백업 (필수)

EAS에서 관리해도 로컬 백업을 만들어두는 것을 강력히 권장한다:

```bash
cd fe/appUser
eas credentials --platform android

# 인터랙티브 메뉴에서:
# "Download" 또는 "Fetch keystore" 선택
# → .jks 파일 다운로드
```

다운로드한 `.jks` 파일은:
- 팀 비밀 저장소(1Password, Vault 등)에 보관
- 절대 Git 저장소에 커밋하지 말 것 (`.gitignore` 확인)

---

## 4. Google Play 서비스 계정 생성 (eas submit 자동화용)

`eas submit`으로 Google Play에 자동 제출하려면 서비스 계정 JSON이 필요하다. `fe/appUser/eas.json`의 `submit.production.android.serviceAccountKeyPath`가 `./play-store-key.json`으로 이미 설정되어 있다.

**단계 1: Google Play Console에 Google Cloud 프로젝트 연결**

1. Google Play Console → `설정` → `API 액세스` 클릭
2. "Google Cloud 프로젝트에 연결" 버튼 클릭
3. 새 프로젝트 생성 또는 기존 프로젝트 선택
4. `연결` 클릭

**단계 2: Google Cloud Console에서 서비스 계정 생성**

1. https://console.cloud.google.com 접속
2. 방금 연결한 프로젝트 선택
3. 좌측 메뉴 `IAM 및 관리자` → `서비스 계정` 클릭
4. `서비스 계정 만들기` 클릭:
   - **서비스 계정 이름**: `eas-submit-moggoji`
   - **설명**: EAS Submit for Google Play
5. `완료` 클릭 (역할은 다음 단계에서 Google Play Console에서 부여)
6. 생성된 서비스 계정 클릭 → `키` 탭 → `키 추가` → `JSON` → 다운로드

다운로드한 JSON 파일을 `fe/appUser/play-store-key.json`으로 저장한다.

이 파일은 `.gitignore`에 `**/play-store-key.json`이 이미 등록되어 있으므로 커밋되지 않는다.

**단계 3: Google Play Console에서 서비스 계정 권한 부여**

1. Google Play Console → `설정` → `API 액세스` 클릭
2. 방금 만든 서비스 계정 옆 `권한 부여` 클릭
3. 역할 설정:
   - `릴리즈 관리자`: 내부/비공개/공개 트랙에 배포 가능
4. `초대 보내기` 클릭

---

## 5. eas submit 자동 제출

`play-store-key.json`이 `fe/appUser/`에 있으면 자동으로 사용된다:

```bash
cd fe/appUser

# production 빌드 완료 후 Google Play에 자동 제출
eas submit --profile production --platform android

# 내부 테스트 트랙에 제출
eas submit --profile production --platform android \
  --android-releases-track internal
```

첫 번째 버전은 **직접 Google Play Console에서 수동 제출**해야 한다. 이후 버전부터 `eas submit`이 자동화된다.

`eas.json`의 submit 설정:

```json
"submit": {
  "production": {
    "android": {
      "serviceAccountKeyPath": "./play-store-key.json"
    }
  }
}
```

---

## 6. Google Cloud FCM 설정 (푸시 알림)

**현재 상태**: FCM이 도입돼 있다. `app.config.js` plugins에 `@react-native-firebase/app`·`@react-native-firebase/messaging`·`expo-notifications`가 포함되고, `features/notification/`에 `fcm-background.ts`·`useFcmToken.ts`·`useFcmMessages.ts`(실 API 알림 목록은 `useGetNotificationList.ts`)가 구현돼 있다.

FCM 콘솔/키를 신규 설정·교체할 때 따르는 단계:

1. Google Cloud Console → Firebase 프로젝트 생성 (또는 기존 Google Cloud 프로젝트에서 Firebase 활성화)
2. Firebase Console → `프로젝트 설정` → `클라우드 메시징` 탭
3. FCM v1 API 활성화: Google Cloud → `API 및 서비스` → `FCM API` 활성화
4. 서버 키 또는 서비스 계정 키 → 백엔드 팀에 전달
5. 빌드 시크릿(`GOOGLE_SERVICES_*`)으로 `GoogleService-Info.plist`·`google-services.json` 주입 (`app.config.js`가 경로 해석)

---

## 7. 내부 배포에서 공개 배포까지

Google Play는 단계적 배포를 지원한다. 처음 배포 시 내부 테스트부터 시작하는 것이 좋다:

```
내부 테스트 (최대 100명, 즉시 이용 가능)
    ↓
비공개 테스트 (알파 트랙, 최대 수백명, Play 검토 없음)
    ↓
공개 테스트 (베타 트랙, 모든 사용자, Play 검토 1~2일)
    ↓
프로덕션 (전체 공개, Play 검토 1~7일)
```

**첫 배포 주의사항**:
- 최초 프로덕션 출시는 **Google Play 검토에 1~7일**이 소요된다
- 이후 업데이트는 보통 몇 시간 내 처리된다
- 앱 아이콘, 스크린샷, 설명, 개인정보처리방침 URL이 모두 입력되어야 심사 신청 가능

**내부 테스트 배포**:

```bash
cd fe/appUser

# Android 빌드 생성
eas build --profile preview --platform android

# 완료된 빌드를 내부 테스트 트랙으로 제출
eas submit --platform android --android-releases-track internal
```
