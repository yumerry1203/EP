# Apple Developer 계정 & App Store 설정 가이드

> 번들 ID **`kr.co.moggoji.app`** 는 `fe/appUser/app.config.js`가 정본이다.

> 대상: iOS 배포를 처음 담당하는 팀원 또는 리드

---

## 목차

1. [Apple Developer Program 등록](#1-apple-developer-program-등록)
2. [App ID (번들 ID) 등록](#2-app-id-번들-id-등록)
3. [App Store Connect 앱 레코드 생성](#3-app-store-connect-앱-레코드-생성)
4. [EAS와 Apple 계정 연결](#4-eas와-apple-계정-연결)
5. [App Store Connect API 키 (CI 자동화용)](#5-app-store-connect-api-키-ci-자동화용)
6. [TestFlight 내부 테스트](#6-testflight-내부-테스트)
7. [App Store 심사 제출](#7-app-store-심사-제출)
8. [연간 갱신 주의사항](#8-연간-갱신-주의사항)

---

## 1. Apple Developer Program 등록

iOS 앱을 배포하려면 Apple Developer Program($99/년)에 등록해야 한다.

**등록 유형**:
- **개인**: 개인 Apple ID로 등록. 앱 퍼블리셔 이름이 개인 이름으로 표시됨.
- **법인**: D-U-N-S 번호 필요. 회사 이름으로 퍼블리셔 등록 가능. 법인 등록 권장.

**등록 단계**:

1. https://developer.apple.com/programs/enroll/ 접속
2. Apple ID로 로그인 (법인이면 회사 Apple ID 사용)
3. 법인 등록 시 D-U-N-S 번호 입력
   - D-U-N-S 번호가 없으면: https://www.dnb.com/duns-number/lookup.html 에서 신청 (처리 1~2주)
4. 결제 정보 입력 ($99)
5. **결제 완료 후 24~48시간 내 활성화** (즉시 활성화 안 됨)

등록 완료 확인: https://developer.apple.com → 로그인 후 대시보드 접근 가능하면 완료.

---

## 2. App ID (번들 ID) 등록

App ID는 앱의 고유 식별자다. 이 프로젝트의 번들 ID는 `kr.co.moggoji.app`이며, `app.config.js`에 고정되어 있다.

**등록 단계**:

1. https://developer.apple.com 로그인
2. `Certificates, Identifiers & Profiles` 메뉴 클릭
3. 좌측 메뉴에서 `Identifiers` 클릭
4. `+` 버튼 → `App IDs` 선택 → `App` 선택
5. 입력:
   - **Description**: moggoji (식별용 설명)
   - **Bundle ID**: `Explicit` 선택 → `kr.co.moggoji.app` 입력
6. **Capabilities** 탭에서 필요한 항목 체크:
   - Push Notifications (푸시 알림 사용 시)
   - Associated Domains (딥링크 사용 시)
7. `Continue` → `Register`

이미 등록되어 있으면 이 단계는 건너뛴다.

---

## 3. App Store Connect 앱 레코드 생성

App Store에 앱을 올리려면 먼저 앱 레코드를 생성해야 한다.

**생성 단계**:

1. https://appstoreconnect.apple.com 접속 (Apple ID로 로그인)
2. `나의 앱` → `+` → `새로운 앱` 클릭
3. 입력:
   - **플랫폼**: iOS 체크
   - **이름**: `모꼬지` (App Store에 표시되는 이름)
   - **기본 언어**: 한국어
   - **번들 ID**: `kr.co.moggoji.app` 선택 (위에서 등록한 App ID 목록에서 선택)
   - **SKU**: 내부 식별자 (예: `moggoji-app`) — 변경 불가, 사용자에게는 안 보임
4. `만들기` 클릭

앱 레코드가 생성되면 스크린샷, 설명, 개인정보처리방침 URL 등을 입력할 수 있다.

---

## 4. EAS와 Apple 계정 연결

EAS가 iOS 앱에 서명하려면 Apple Developer 계정과 연결해야 한다. EAS가 자동으로 인증서와 프로비저닝 프로파일을 생성·관리한다.

**연결 방법 1: 빌드 시 자동 프롬프트 (권장)**

```bash
cd fe/appUser
eas build --profile production --platform ios

# 다음과 같은 프롬프트가 나타남:
# ? Would you like to log in to your Apple account? › Yes
# ? Apple ID: your-apple-id@example.com
# ? Password: (또는 App Store Connect API 키 사용)
# → EAS가 자동으로 인증서·프로비저닝 생성
```

**연결 방법 2: 명시적 credentials 설정**

```bash
cd fe/appUser
eas credentials --platform ios

# 인터랙티브 메뉴에서:
# 1. Set up new credentials
# 2. Apple ID 입력
# 3. EAS가 Distribution Certificate + Provisioning Profile 자동 생성
```

자격증명 현황 확인:

```bash
eas credentials --platform ios
# 현재 등록된 인증서, 프로비저닝 프로파일 목록 출력
```

---

## 5. App Store Connect API 키 (CI 자동화용)

CI/CD에서 `eas submit`을 자동으로 실행하려면 Apple 계정 비밀번호 대신 **API 키**를 사용해야 한다. Apple ID + 비밀번호 방식은 2FA로 인해 CI 자동화가 어렵다.

**API 키 생성 단계**:

1. https://appstoreconnect.apple.com → 로그인
2. `사용자 및 액세스` → `통합` 탭 → `App Store Connect API` 클릭
3. `+` 버튼 → 키 생성:
   - **이름**: `eas-submit-moggoji`
   - **역할**: `Developer` (빌드 제출에 충분)
4. `생성` 클릭 → **`.p8` 파일 다운로드**

**중요**: `.p8` 파일은 **이 순간에만 다운로드 가능**하다. 화면을 닫으면 다시 받을 수 없다. 즉시 안전한 곳에 보관하라.

키 정보를 메모해 둘 것:
- **Issuer ID**: 페이지 상단에 표시
- **Key ID**: 키 목록에서 확인

**API 키 파일 저장 위치**:

```
fe/appUser/AuthKey_<KeyID>.p8
```

이 파일은 `.gitignore`에 포함되어 있으므로 절대 커밋되지 않는다.

**EAS에 API 키 등록**:

```bash
cd fe/appUser
eas credentials --platform ios

# 메뉴에서:
# "Use an existing App Store Connect API Key"
# → Issuer ID, Key ID, .p8 파일 경로 입력
```

또는 `eas.json`에 직접 설정 (→ [APPUSER-STORE-AND-RELEASE.md §4](../APPUSER-STORE-AND-RELEASE.md) 참고)

---

## 6. TestFlight 내부 테스트

TestFlight는 Apple의 **공식 앱 베타 테스트 플랫폼**이다. 스토어 심사 없이 최대 100명 내부 테스터에게 앱을 배포할 수 있다.

**내부 테스트 설정 단계**:

1. App Store Connect → 앱 선택 → `TestFlight` 탭
2. `내부 그룹` → `+` → 그룹 이름 입력 (예: "개발팀")
3. 그룹에 테스터 Apple ID 추가

**EAS Preview 빌드 → TestFlight 업로드**:

```bash
cd fe/appUser

# 1. production 빌드 생성 (TestFlight는 production 빌드 사용)
eas build --profile production --platform ios

# 2. App Store Connect에 제출
eas submit --profile production --platform ios
# → TestFlight에 자동 업로드됨
```

테스터는 TestFlight 앱을 설치 후 초대 메일의 링크로 앱을 설치한다.

---

## 7. App Store 심사 제출

**제출 전 준비 사항** (App Store Connect에서 작성):
- 앱 설명 (한국어)
- 스크린샷 (iPhone 6.5인치, 6.7인치 필수)
- 앱 아이콘 (1024x1024 PNG)
- 개인정보처리방침 URL
- 지원 URL
- 연령 등급 설정

**제출 단계**:

1. EAS production 빌드 완료 → `eas submit --platform ios` 실행
2. App Store Connect → `앱 심사를 위해 제출`
3. 심사 항목 체크 (광고 식별자, 암호화 사용 여부 등)
4. 제출 → 심사 시작 (보통 **1~3 영업일** 소요)

`app.config.js`의 `ITSAppUsesNonExemptEncryption: false` 설정으로 암호화 관련 자가 심사는 자동 처리된다.

심사 중 거절 사유가 생기면 App Store Connect에서 피드백 확인 후 수정 제출한다.

---

## 8. 연간 갱신 주의사항

Apple Developer Program은 **연간 갱신**(매년 $99)이 필요하다.

- 계정이 만료되면 **App Store에서 앱이 제거**된다
- 만료 60일 전부터 Apple이 이메일 알림을 보낸다
- 자동 갱신 설정을 권장한다 (Account → Membership → Auto-Renew)
- 법인 계정의 경우 갱신 담당자를 지정하고 Apple ID 접근 권한을 유지해야 한다

**자격증명 만료**: 배포 인증서는 1년 유효, 프로비저닝 프로파일은 1년 유효. 만료 시 `eas credentials --platform ios`로 갱신한다.
