# Expo · EAS (appUser)

> 진실: `fe/appUser/package.json`, `app.config.js`, `eas.json`. 세부 절차는 `appUser/docs/SETUP-GUIDE.md`, `BUILD-AND-DEPLOY.md`.

## EAS-Only 정책

- **로컬 네이티브 빌드 스크립트 없음.** Dev Client APK/IPA는 EAS Build로 생성
- `expo run:android`, `expo run:ios`, `expo prebuild` 등 로컬 네이티브 빌드 명령은 package.json에 없음
- **워크플로우**: EAS Build → Dev Client 설치 → `pnpm dev:app` (Metro) 일상 개발
- **팀 공유**: 1명이 EAS Build 실행 → APK/IPA 공유 → 팀원 각자 설치

## 정책 (코드에서 파생 불가능한 결정)

- **runtimeVersion**: `policy: 'appVersion'` — 네이티브 변경 시 재빌드, OTA는 JS만
- **프로파일**: `base` → `development`(시뮬) / `development:device` / `preview` / `production`
- **expo-doctor**: 일부 경고는 모노레포·의존성 메이저 업 의도와 충돌할 수 있음 — 출력과 `package.json`을 함께 보고 판단
- **transitive 보안 (audit)**: Expo 55 체인에서 `metro-config`→`yaml`, `@expo/metro-config`→`postcss`, `@expo/cli`→`ws`, `@expo/config-plugins`→`xcode`→`uuid@7` 등이 `pnpm audit`에 잡힐 수 있음. FE는 `fe/package.json` `pnpm.overrides`로 patch/minor만 상향(`yaml`·`postcss`·`ws` 8.x). **`uuid`는 `xcode` major 호환 때문에 override 보류** — SDK/`xcode` upstream 업데이트가 근본 해결. 절차·표: [`monorepo.md`](./monorepo.md) §pnpm 의존성 보안
