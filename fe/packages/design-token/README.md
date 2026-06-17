# @repo/design-token

EF 프론트엔드 모노레포 공통 패키지 — **디자인 토큰 및 Tailwind 프리셋**. API·HTTP는 `@repo/api`가 담당합니다.

---

## 소스 구조

```
packages/design-token/
├── src/
│   ├── index.ts                    # 토큰 re-export
│   ├── tokens/                     # colors · typography · radius · shadow · zIndex
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   ├── radius.ts
│   │   ├── shadow.ts
│   │   ├── zIndex.ts
│   │   └── index.ts
│   ├── tailwind/
│   │   ├── preset.js               # Web (webAdmin) — src 직접
│   │   └── preset.native.js        # RN ESM 소스
│   └── styles/
│       └── fonts.css               # Pretendard @font-face
├── dist/                           # tsup 빌드 (gitignore)
│   └── tailwind/
│       ├── preset.cjs
│       └── preset.native.cjs       # appUser Metro require()용
├── tsup.config.ts
└── package.json
```

**spacing**: 별도 토큰 파일 없음. `preset.js` / `preset.native.js` 모두 **Tailwind 기본 spacing 스케일** 유지 (테마 override 없음).

---

## package.json exports

| export 키 | 경로 | 사용처 |
|-----------|------|--------|
| `.` | `src/index.ts` | JS/TS에서 토큰 import |
| `./tokens` | `src/tokens/index.ts` | `import { colors } from '@repo/design-token/tokens'` |
| `./tailwind/preset.js` | `src/tailwind/preset.js` | webAdmin Vite (ESM, **빌드 불필요**) |
| `./tailwind/preset.native.js` | `src/tailwind/preset.native.js` | ESM 소비 환경 |
| `./tailwind/preset.cjs` | `dist/tailwind/preset.cjs` | Web CJS |
| `./tailwind/preset.native.cjs` | `dist/tailwind/preset.native.cjs` | appUser Metro (**dist 필수**) |
| `./styles/fonts.css` | `src/styles/fonts.css` | `@font-face` |

---

## 빌드

```bash
# fe 루트
pnpm build:common          # @repo/design-token tsup → dist/

# 패키지 내
pnpm build                 # 동일
pnpm build:watch           # watch
```

| 대상 | preset | 빌드 필요 |
|------|--------|----------|
| webAdmin | `preset.js` (src) | **아니오** — Vite HMR |
| appUser | `preset.native.cjs` (dist) | **예** — `pnpm build:common` |

`package.json` `prepare`: `tsup` — `pnpm install` 시 dist 자동 생성. CI에서도 별도 `build:common` 불필요. (로컬 토큰 라이브 편집 시에는 `pnpm build:common` 또는 `build:watch` 필요 — `fe/CLAUDE.md` §디자인 토큰 참고)

---

## 사용 예

```javascript
// webAdmin/tailwind.config.js
import efPreset from '@repo/design-token/tailwind/preset.js'

export default {
  presets: [efPreset],
  content: ['./src/**/*.{ts,tsx}'],
}
```

```javascript
// appUser/tailwind.config.js (요약)
module.exports = {
  presets: [
    require('nativewind/preset'),
    require('@repo/design-token/tailwind/preset.native.cjs'),
  ],
}
```

```typescript
import { colors, typography, zIndex } from '@repo/design-token/tokens'
```

---

## 토큰 요약

### Colors · Typography · zIndex · Radius

- Gray: `gray-1` (#999999, 가장 밝음) ~ `gray-4` (#1A1A1A, 가장 어두움)
- Typography Tailwind 클래스: `text-title-1`, `text-body-3` 등
- zIndex Tailwind 클래스: `z-dropdown`, `z-modal`, `z-toast`, `z-alert`
- Radius: `none` · `sm`(4) · `md`(8) · `lg`(12) · `xl`(16) · `card`(20) · `2xl`(24) · `3xl`(32) · `full` — arbitrary `rounded-[...]` 금지

### Spacing

Tailwind 기본 스케일 (`mt-8` = 2rem = 32px). design-token preset은 spacing 테마를 덮어쓰지 않음.

---

## Import 규칙

| 용도 | 예 |
|------|-----|
| 토큰 | `import { colors } from '@repo/design-token/tokens'` |
| Web preset | `import efPreset from '@repo/design-token/tailwind/preset.js'` |
| CSS | `@import '@repo/design-token/styles/fonts.css'` |

앱 소스에서 `../packages/design-token/...` 상대경로 직접 참조 금지 — 항상 패키지명 사용.

---

## TypeScript paths (양 앱 공통 패턴)

```json
{
  "compilerOptions": {
    "paths": {
      "@repo/design-token": ["../packages/design-token/src/index.ts"],
      "@repo/design-token/*": ["../packages/design-token/src/*"]
    }
  }
}
```

상세: [webAdmin/docs/DESIGN-TOKEN-GUIDE.md](../../webAdmin/docs/DESIGN-TOKEN-GUIDE.md)

---

## @repo/design-token vs @repo/api

| design-token | api |
|--------------|-----|
| 디자인 토큰 · Tailwind preset · fonts.css | API 함수 · HTTP 클라이언트 |
| | 에러 코드 · `parseApiError` · 공용 타입 |
