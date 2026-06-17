# 08 — web↔app 수렴 잔여

> 정본 규칙은 [conventions.md](../../.claude/knowledge/conventions.md). 여기는 잔여 작업 목록만.

- [ ] **app validation 프리미티브 `shared/lib/validation/` 복귀** (선택, ROI 중) — web 구조와 정렬. 현재 `features/auth/validation.ts`.
- [ ] **app 기존 `onChange` 폼 10개 → `onTouched`** — 잔존 허용 상태(conventions §폼). 전체 통일 시 일괄.
- [ ] **(선택) auth store 위치** — app `shared/stores/authStore` ↔ web `entities/auth/store` 정렬 여부 판단 (저ROI — 유지도 가능).
