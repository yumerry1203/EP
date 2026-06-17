---
description: "iOS 디바이스 테스트 — appUser-device-tester 로 스모크/기획대조 실행. 사용법: /dt [smoke|spec <기능>|<기능>]"
---

# /dt — 디바이스 테스트 (iOS)

`appUser-device-tester` 서브에이전트로 **실제 iOS 시뮬레이터를 조작해 appUser 동작을 검증**한다. 유닛테스트(`pnpm test`)와 별개.

인자: `$ARGUMENTS`
- (없음) 또는 `smoke` → 스모크 스위트(S1~S4, 골격 검증)
- `spec <기능>` → 기획 의도 대조 (figmaNode·plan 기준 요소·문구·플로우)
- `<기능>` → 해당 기능 타깃 (스펙 있으면 대조, 없으면 사용자에게 질문)

## 절차

### 1. 디스패치
`appUser-device-tester` 에이전트를 호출한다. 전달:
- 모드/대상 = `$ARGUMENTS` (없으면 `smoke`)
- 오늘 날짜 토큰(증거 파일명용)
- iOS 세션명(기본 `ios-test`)

### 2. 반환 처리 — STATUS 분기

**`STATUS: NEEDS_SPEC`** 인 경우 (기대값이 기획에 없음 → **추측 금지**):
1. 에이전트가 준 질문들을 **사용자에게 그대로 물어본다** (AskUserQuestion 등).
2. 받은 답을 기대값으로 정리한다.
3. (선택) 그 기대값을 해당 기능 시나리오 스펙으로 적립 — `.dt-local/` 의 기능별 시나리오 메모(gitignored, 개발자별 로컬).
4. 답을 포함해 **에이전트를 재호출**한다.

**`STATUS: DONE`** 인 경우:
1. 결과 표(시나리오별 PASS/FAIL/BLOCKED)와 FINDINGS 를 사용자에게 요약 보고.
2. (선택) 로컬 평가 노트가 있으면 갱신 — `.dt-local/eval-notes.md`(gitignored, 개발자별 로컬)에 이번 실행 결과·증거 스샷 경로 append. 개인 평가 문서를 따로 두는 경우 그 경로는 하드코딩하지 않는다.

### 3. 규칙

- **iOS 전용.** Android 요청은 #564 사유로 거절(에이전트가 처리).
- **비파괴 우선.** 파괴적 동작(초대 수락/거절·탈퇴·비번변경 등)은 사용자가 명시 허용했을 때만.
- **자격증명**은 어떤 repo 추적 파일·스크린샷·보고문에도 평문으로 남기지 않는다. 계정 정본은 `.dt-local/accounts.local.md`(gitignored, 개발자별 로컬 — 각자 생성).
- **증거 스샷**은 `.dt-local/assets/`(gitignored)에 저장.

## 참고

- 로컬 산출물(계정·증거 스샷·평가 노트)은 모두 `.dt-local/`(gitignored) — 개발자별 로컬, repo에 안 올라감. 각자 `.dt-local/accounts.local.md` 를 생성해 사용.
- 알려진 블로커: Android #564 (stale launcher hierarchy) — iOS 전용 운용.
