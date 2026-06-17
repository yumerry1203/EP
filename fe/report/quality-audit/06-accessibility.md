# 06 — 접근성

> 남은 작업 없음. webAdmin 은 내부 관리자 도구 — 공개 서비스용 full WCAG/웹접근성 인증 비대상. 키보드 조작성(Radix 내장 + `<form>` Enter)·컴포넌트/폼 단위 axe 가드로 갈음.

## 비-범위 (의도적 de-scope)

- **페이지 레벨 WCAG axe(`@axe-core/playwright`)** — 내부 어드민이라 ROI 낮음(법적 의무 X, e2e 는 수동 전용 잡이라 머지 게이트도 아님). 컴포넌트·폼 단위 jest-axe 가드로 갈음. 공개 서비스로 확장 시 재검토.
- **브랜드 색 대비(`#11C5A7`)** — 색 토큰 결정 사항이라 마크업 접근성 트랙과 분리. 필요 시 디자인 토큰 차원에서 다룬다.

## 비고

- **상시 가드**(이미 동작): `shared/ui/__a11y.test.tsx`(jest-axe — primitive 8종 + `Progress`; progressbar role 은 `aria-label` 필수, `OrgnzProgressModal` 선례) · `LoginForm.test.tsx`·`select-box.test.tsx`(라벨↔입력 axe). primitive 추가 시 `__a11y` 목록에 한 줄 추가.
- **키보드**: 모달 focus trap+Escape·Select 화살표 네비는 Radix 내장. 폼 Enter 제출은 [`FORM_VALIDATION_GUIDE`](../../webAdmin/docs/FORM_VALIDATION_GUIDE.md) 컨벤션.
- app 은 이모지·Ionicons 금지 + `@repo/icons`/`@assets` SVG만 → 스크린리더 호환에 유리. `accessibilityLabel` 강제는 CONVENTION.
- `<Text>` 줄바꿈 `{'\n'}` 강제(`<br/>` 미렌더) — 텍스트 의미 보존.
