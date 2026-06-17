# 키·인증서·토큰 관리 통합 가이드

> `fe/appUser/play-store-key.json` 경로 노출 규칙은 `fe/appUser/eas.json`의 `submit` 설정과 동일하다.

> 대상: 자격증명을 처음 설정하거나 분실·갱신이 필요한 팀원

---

## 목차

1. [전체 자격증명 맵](#1-전체-자격증명-맵)
2. [EAS Credentials CLI](#2-eas-credentials-cli)
3. [EXPO_TOKEN 발급 및 GitLab 등록](#3-expo_token-발급-및-gitlab-등록)
4. [.gitignore 확인](#4-gitignore-확인)
5. [분실 시 대응](#5-분실-시-대응)

---

## 1. 전체 자격증명 맵

| 자격증명 | 용도 | 보관 위치 | 관리 주체 |
|---------|------|-----------|---------|
| Apple Developer 계정 | iOS 빌드·배포 | Apple Developer Portal | 팀 계정 |
| iOS 배포 인증서 | iOS 앱 서명 | EAS 자동 관리 (`eas credentials`) | EAS |
| iOS 프로비저닝 프로파일 | 기기·앱 연결 | EAS 자동 관리 (`eas credentials`) | EAS |
| App Store Connect API 키 (.p8) | CI/CD `eas submit` 자동화 | `fe/appUser/AuthKey_<KeyID>.p8` (gitignore) | 로컬 + EAS |
| Google Play 계정 | Android 배포 | Google Play Console | 팀 계정 |
| Android Keystore (.jks) | Android 앱 서명 | EAS 자동 관리 + 팀 비밀 저장소 백업 필수 | EAS + 팀 |
| Google 서비스 계정 JSON | `eas submit` Android 자동화 | `fe/appUser/play-store-key.json` (gitignore) | 로컬 |
| EXPO_TOKEN | GitLab CI OTA 자동화 | GitLab CI 환경변수 (Masked, Protected) | GitLab |
| FCM 서버 키 | 푸시 알림 (미도입) | 서버팀 관리 | TBD |

---

## 2. EAS Credentials CLI

EAS CLI로 전체 자격증명을 관리할 수 있다.

```bash
cd fe/appUser

# 전체 자격증명 현황 확인 (iOS + Android 모두)
eas credentials

# iOS 자격증명만 확인
eas credentials --platform ios

# Android 자격증명만 확인
eas credentials --platform android
```

### iOS 자격증명 재생성

인증서가 만료되었거나 문제가 생긴 경우:

```bash
eas credentials --platform ios

# 인터랙티브 메뉴에서:
# → "Distribution Certificate" 선택
# → "Revoke and create new" 선택
# → EAS가 Apple에서 인증서 삭제 후 새로 생성
```

### Android Keystore 백업

```bash
eas credentials --platform android

# 인터랙티브 메뉴에서:
# → "Keystore" 선택
# → "Download Keystore" 선택
# → .jks 파일 저장 후 팀 비밀 저장소에 보관
```

---

## 3. EXPO_TOKEN 발급 및 GitLab 등록

`EXPO_TOKEN`은 GitLab CI 러너가 Expo/EAS 서비스에 인증할 때 사용하는 토큰이다. `eas login` 인터랙티브 명령이 불가능한 CI 환경에서 계정 인증을 대체한다.

### 발급 방법 (Robot 계정 권장)

Robot 계정은 팀원 퇴사와 무관하게 CI가 계속 동작하도록 하는 서비스 전용 계정이다.

1. https://expo.dev 접속 → `fingate-platform` Organization으로 로그인
2. Organization 페이지 → `Members` 탭 → `Robots` 탭 클릭
3. `Create Robot` 버튼 클릭:
   - **Name**: `gitlab-ci-moggoji`
   - **Role**: `Developer` (EAS Update/Build 권한 충분)
4. `Create Robot` 완료 후 Robot 상세 페이지 진입
5. `Create token` 클릭 → Access Token 생성
6. **토큰은 이 순간 한 번만 표시된다.** 즉시 복사해서 비밀번호 관리자에 저장

개인 계정 토큰 발급 (Organization이 없는 경우):
https://expo.dev/accounts/fingate-platform/settings/access-tokens

### GitLab에 등록

1. GitLab Group(또는 프로젝트) → `Settings` → `CI/CD` → `Variables`
2. `Add variable` 클릭:
   - **Key**: `EXPO_TOKEN`
   - **Value**: (위에서 복사한 토큰)
   - **Type**: `Variable`
   - **Protect variable**: 체크 (protected branch에서만 노출)
   - **Mask variable**: 체크 (로그에서 `***`로 가려짐)
   - **Expand variable reference**: 해제
3. `Add variable` 저장

CI job에서 사용 예:

```yaml
variables:
  EXPO_TOKEN: $EXPO_TOKEN  # GitLab Variables에서 자동 주입

script:
  - eas whoami            # 인증 확인 (fingate-platform 출력)
  - eas update --channel preview
```

### 토큰 관리 원칙

- 토큰을 코드나 저장소에 커밋하지 않는다 (`.env` 파일 포함 모두 금지)
- 6개월~1년 주기로 재발급 권장
- 퇴직자 개인 토큰은 즉시 폐기하고 Robot 토큰으로 교체
- 유출 의심 시: https://expo.dev/accounts/fingate-platform → Access Tokens → 해당 토큰 삭제

---

## 4. .gitignore 확인

다음 파일들은 절대 Git 저장소에 커밋하면 안 된다. 현재 `fe/.gitignore`에 이미 등록되어 있다:

```gitignore
# 민감한 자격증명 파일 — 절대 커밋 금지
**/play-store-key.json
**/AuthKey_*.p8
**/*.jks
**/.env.local
```

커밋 전 확인:

```bash
cd fe
git status

# play-store-key.json, AuthKey_*.p8 등이 목록에 나타나면 위험
# .gitignore에 제대로 등록되어 있는지 확인
```

만약 이미 커밋된 경우:

```bash
# 파일을 Git 추적에서 제거 (파일은 로컬에 유지)
git rm --cached fe/appUser/play-store-key.json
git commit -m "chore: remove sensitive credentials from tracking"

# 이미 원격에 푸시됐다면 키를 즉시 재발급해야 한다
```

---

## 5. 분실 시 대응

### iOS 인증서 분실

EAS에서 재생성 가능하다. 영구 데이터 손실 없음.

```bash
eas credentials --platform ios
# → "Distribution Certificate" → "Revoke and create new"
```

### Android Keystore 분실

**복구 불가능하다.** 이 경우:

1. EAS 백업본이 있으면: `eas credentials --platform android` → "Download Keystore"
2. 팀 비밀 저장소에 백업이 있으면: 복원 후 EAS에 재등록
3. **백업 없이 완전 분실 시**: 새 Keystore로 새 앱 배포 필요 (기존 앱 업데이트 불가)

Keystore 분실 방지를 위해 반드시 팀 비밀 저장소(1Password, HashiCorp Vault 등)에 백업하라.

### App Store Connect API 키 (.p8) 분실

Apple Developer → Certificates, Identifiers & Profiles → Keys에서 해당 키를 폐기하고 새로 발급한다. `.p8` 파일은 재다운로드 불가능하므로 분실 시 신규 발급 후 EAS 재등록이 필요하다.

```bash
eas credentials --platform ios
# → API Key 섹션에서 새 키 등록
```

### Google 서비스 계정 JSON 분실

Google Cloud Console → 서비스 계정 → 키 탭에서 기존 키를 비활성화하고 새 키를 발급한다.

1. 기존 키 비활성화: Google Cloud Console → 서비스 계정 → 해당 서비스 계정 → `키` 탭 → 기존 키 `사용 중지`
2. 새 키 발급: `키 추가` → `JSON` → 다운로드
3. `fe/appUser/play-store-key.json` 교체

### EXPO_TOKEN 분실 또는 유출

1. https://expo.dev/accounts/fingate-platform → Robot 계정 페이지 → 토큰 폐기
2. 새 토큰 발급 (§3 참고)
3. GitLab CI Variables의 `EXPO_TOKEN` 값 교체
