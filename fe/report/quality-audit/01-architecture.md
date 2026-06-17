# 01 — 아키텍처·경계

> 남은 작업: 대형 단일 파일 분해. (FSD 경계·배럴 금지·도메인 네스팅 위반은 ESLint ~20블록이 신규부터 차단)

## 남은 작업

- **대형 shared 컴포넌트 분해** — `shared/components/data-grid.tsx` 1419 · `shared/components/tree-multi-select.tsx` 970 · `shared/components/tree-list.tsx` 589 · `shared/components/calendar.tsx` 419. 서브 훅/하위 컴포넌트 추출. 안정 컴포넌트라 회귀 가드(테스트) 선행.
- **대형 feature 모달 분해** — `OptionScheduleSetModal` 563 · `TransportFormModal` 523 · `ScheduleFormModal` 474 · `InviteMemberPopup` 447. form-body/section 추출.
- **`OptionScheduleSelectPopup`(appUser 642) 분해** — RN 화면 섹션 컴포넌트화.

> `routeTree.gen.ts`(882)는 TanStack Router 자동생성 — 대상 아님.

## 비대상 (의도적)

- format 유틸 web/app 중복 (시그니처 상이 — `fe/CLAUDE.md` 명시)
- shared 디렉터리 배럴 없음 (정책)
