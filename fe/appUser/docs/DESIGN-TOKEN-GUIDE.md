# moggoji 디자인 토큰 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md).

> **정본**: 전체 토큰 표·예시는 [COMPONENT-GUIDE.md §5](./COMPONENT-GUIDE.md#5-디자인-토큰-가이드), 토큰 소스는 [@repo/design-token](../../packages/design-token/README.md). 이 문서는 **핵심 치트시트 + appUser 고유 노트**만 둔다(중복 방지).

---

## 핵심 치트시트

| 항목 | 규칙 |
|------|------|
| **Typography** | `<Text variant="m-7">` **필수** (className으로 fontSize 지정 금지 — fontFamily 미적용). variant 전체 표 → COMPONENT-GUIDE §5.2 |
| **색상** | NativeWind className (`bg-primary`·`text-gray-1~4`(1 밝음→4 어두움)·`text-danger` 등). 하드코딩 금지 |
| **Spacing** | 표준 Tailwind 스케일 (1 unit = 4px, `px-6`=24px). arbitrary·비표준 금지 |
| **Radius** | `rounded-{sm·md·lg·xl·card(20)·2xl·3xl·full}` 토큰만. `rounded-[..]` arbitrary 금지 |
| **Shadow** | `style={shadows.x}` (`@/shared/config/theme`) — NativeWind shadow 클래스 미사용. 인라인 shadow 금지 |
| **Z-Index** | `style={{ zIndex: zIndex.modal }}` (`@repo/design-token/tokens`) |
| **동적 class** | `mt-${x}` 금지 → 상수 map 또는 `cn()` |
| **NativeWind 불가 영역** | `theme.ts`의 `colors` import (React Navigation `screenOptions`·`ActivityIndicator` 등) |

> 전체 색상/variant/radius 표·AppImage(blur hash)는 [COMPONENT-GUIDE.md §5](./COMPONENT-GUIDE.md#5-디자인-토큰-가이드)·§3.

---

## 설정 (preset.native.cjs)

```js
// tailwind.config.js — RN 전용 preset (px 기준, CJS)
presets: [require('nativewind/preset'), require('@repo/design-token/tailwind/preset.native.cjs')]
```

| 항목 | preset.js (Web) | preset.native.cjs (RN) |
|------|----------------|----------------------|
| spacing·fontSize | rem | px |
| fontFamily | Web fallback 배열 | TTF 파일명 단일 |
| shadow | CSS boxShadow | 없음 (StyleSheet `shadows`로 처리) |

---

## appUser 고유 노트

### `shadows` 프리셋 실제 값 (정본: `shared/config/theme.ts`)

```ts
// Platform.select로 iOS(shadow*)/Android(elevation) 분기
sm:      ios{ opacity:0.06, radius:4,  offset:(0,1) } / android{ elevation:2 }
default: ios{ opacity:0.08, radius:8,  offset:(2,2) } / android{ elevation:4 }
md:      ios{ opacity:0.12, radius:16, offset:(0,4) } / android{ elevation:8 }
lg:      ios{ opacity:0.16, radius:24, offset:(0,8) } / android{ elevation:16 }
```

### Input 단일 줄 수직 정렬

typography 토큰(m-11 등)은 lineHeight가 본문용(24px)이라 단일 줄 Input에서 텍스트가 밀린다. Input 컴포넌트는 `lineHeight: 14`(fontSize와 동일) + `includeFontPadding: false`(Android)로 정렬한다.

---

## 관련 문서

- [COMPONENT-GUIDE.md §5](./COMPONENT-GUIDE.md#5-디자인-토큰-가이드) — 토큰 전체 표·예시 (정본)
- [CONVENTION.md §8](./CONVENTION.md#8-스타일링-규칙-nativewind) — 스타일링 규칙
- [@repo/design-token README](../../packages/design-token/README.md) — 토큰 소스
