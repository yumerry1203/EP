# Expo 가이드 인덱스

> **정본:** `fe/package.json`, `fe/appUser/package.json`, `app.config.js`  
> **대상:** Expo를 처음 접하는 팀원. 아래 표에서 문서를 고른다.

## 어떤 문서를 봐야 하나?

| 상황 | 문서 |
|------|------|
| 오늘 처음 앱을 실행해 보고 싶다 | [01-expo-go.md](./01-expo-go.md) |
| `expo-secure-store` 등 네이티브 모듈이 필요하다 | [02-dev-build.md](./02-dev-build.md) |
| QA팀에 줄 빌드 또는 스토어 제출 빌드가 필요하다 | [03-eas-build.md](./03-eas-build.md) |
| 스토어 심사 없이 JS만 빠르게 배포하고 싶다 | [04-eas-update.md](./04-eas-update.md) |
| 네이티브 코드를 직접 열어 디버깅해야 한다 | [05-xcode.md](./05-xcode.md) |
| Apple Developer 계정·App Store 설정이 필요하다 | [06-apple-setup.md](./06-apple-setup.md) |
| Google Play Console·Android 배포가 필요하다 | [07-google-setup.md](./07-google-setup.md) |
| 인증서·키스토어·EXPO_TOKEN 등 자격증명을 관리해야 한다 | [08-credentials.md](./08-credentials.md) |
| 스토어 계정 최초 등록·바이너리·버전 정책 전체 | [APPUSER-STORE-AND-RELEASE.md](../APPUSER-STORE-AND-RELEASE.md) |

## 작업 디렉토리

모든 EAS 명령어는 **`fe/appUser/`** 에서 실행한다.
Metro 시작(`pnpm dev:app`)은 **`fe/`** 루트에서 실행한다.

## 핵심 값 (빠른 참조)

| 항목 | 값 |
|------|----|
| 패키지명 (iOS/Android) | `kr.co.moggoji.app` |
| Expo owner | `fingate-platform` |
| Expo project ID | `2ab975f4-29c8-434a-8623-09c3a28808d2` |
| EAS update URL | `https://u.expo.dev/2ab975f4-29c8-434a-8623-09c3a28808d2` |
| SDK | Expo 55.0.15 / RN 0.83.4 |
| Transitive audit | `pnpm audit`(fe 루트) · override 정본 `fe/package.json` — [SETUP-GUIDE §2.4](../SETUP-GUIDE.md) · [monorepo.md](../../../.claude/knowledge/monorepo.md) §pnpm 의존성 보안 |
