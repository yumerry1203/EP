# 하네스 잔여 작업 (webAdmin · appUser)

> webAdmin·appUser 하네스(ESLint·reviewer·hook·CI) 감사에서 남은 **actionable 잔여**만. 핵심 findings 는 이미 코드 반영됨.
> 정본: 공통 컨벤션 [`.claude/knowledge/conventions.md`](../.claude/knowledge/conventions.md) · 앱별 `*/CLAUDE.md` · 앱별 `*/eslint.config.js`

## webAdmin

1. **`useAuthStore` cross-domain read 점진 이관** (저ROI, ESLint warn-tracked)
   - `entities/auth/store` 의 `useAuthStore` selector 를 features 에서 직접 read 하는 곳: `features/company` 6곳(`useScopedOrgnzTree`·`useMemberListPage`·`useIsServiceOperator`·`hrCode/ui/HrCodeManageList`·`group/delegation/useDelegatePermissionSearch`·`orgnz/OrgnzManageList`), `features/event` 2곳(`event-list/EventListContent`·`SelectEvent`). (auth·masking 자도메인 read 는 정상 — 대상 아님)
   - 목표: `entities/auth/usePermissions` 등 wrapper 훅 경유로 이관해 auth store 변경 시 ripple 범위 축소. ESLint 가 warn 으로 감지만(`webAdmin/eslint.config.js`). company 우선 → event 순.
2. **(선택) `react/no-array-index-key` ESLint 승격** (저ROI) — 현재 `webAdmin/eslint.config.js` 에 없음. reviewer 수동 체크를 자동 감지로 승격 가능. 도입 시 기존 코드 영향 범위 먼저 확인 후 `warn` 부터.

## appUser

1. **(선택) ESLint 룰 승격 후보** (저ROI) — `react/display-name`·`react/no-array-index-key` 둘 다 현재 `appUser/eslint.config.js` 에 없음. `appUser/CLAUDE.md` 의 "컴포넌트 `displayName` 필수"·"리스트 key=`item.id`(`key={index}` 금지)" 규칙을 reviewer 수동 체크에서 ESLint 자동 감지로 승격 가능. 도입 시 기존 코드 영향 범위 먼저 확인 후 `warn` 부터.

## 검증

```bash
pnpm -F webAdmin lint && pnpm -F webAdmin type-check
pnpm -F appUser lint && pnpm -F appUser type-check
```
