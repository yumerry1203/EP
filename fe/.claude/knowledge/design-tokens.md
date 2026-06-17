# `@repo/design-token`

> 진실: `packages/design-token/src/tokens/`, `src/tailwind/preset.js`, `src/tailwind/preset.native.js` (소스), `dist/tailwind/preset.native.cjs` (appUser 소비), `package.json` `exports`.

## 코드에서 파생 불가능한 규칙

- **Gray**: `gray-1`(밝음) ~ `gray-4`(어두움), 숫자 클수록 어두움
- **RN shadow**: NativeWind `shadow-*` 대신 `@/shared/config/theme`의 `shadows` + `style`
- 위험/파괴적 액션: Tailwind `danger` 계열 (`bg-danger`, `text-danger`). iOS `Alert`의 `destructive`는 API 이름 유지
- **Spacing**: 표준 Tailwind 스케일 사용 결정 (preset에서 spacing override 없음)
