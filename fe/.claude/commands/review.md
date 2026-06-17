---
description: "현재 작업 트리의 변경분을 webAdmin-reviewer / appUser-reviewer 에이전트로 자동 리뷰. CI 의 review:ai 잡과 동일한 룰을 사용한다."
---

인덱스: [`.claude/README.md`](../README.md)

# /review — 로컬 코드 리뷰 (CI 와 동일 룰)

현재 작업 트리의 변경분을 **CI 의 MR 리뷰 봇과 동일한 룰** 로 사전 검증한다.

> **단일 source of truth**: `fe/.claude/agents/webAdmin-reviewer.md` · `fe/.claude/agents/appUser-reviewer.md`
>
> 로컬 `/review` 와 GitLab CI `review:ai` 잡(`fe/scripts/mr-review.sh`)이 **같은 에이전트 파일** 을 사용하므로 기준이 항상 일치한다.
> 룰을 수정할 때는 해당 reviewer 에이전트 파일만 편집하면 된다 (양쪽 즉시 적용).

## 순서

### 1. 변경 범위 확인

다음 명령으로 변경분을 파악한다 (3개를 병렬로 실행):

```bash
git status
git diff --stat
git diff HEAD          # uncommitted (staged + unstaged)
```

> 추가 컨텍스트가 필요하면 `git log --oneline -10` 으로 최근 커밋 흐름도 확인.
> 브랜치 분기점 비교가 필요하면 `git diff $(git merge-base HEAD origin/develop)..HEAD`.

### 2. Scope 자동 감지

변경 파일 경로로 어느 영역인지 판단:

| 경로 패턴 | scope | 호출할 에이전트 |
|-----------|-------|----------------|
| `webAdmin/**` | webAdmin | `webAdmin-reviewer` |
| `appUser/**` | appUser | `appUser-reviewer` |
| `packages/**` (`@repo/api`·`@repo/design-token`·`@repo/common-code`·`@repo/icons`) | packages | **양쪽 모두 병렬** (양 앱 영향) |
| 두 영역 이상 동시 변경 | mixed | **양쪽 모두 병렬** |
| CI/문서/설정만 (`.gitlab-ci.yml`·`*.md` 등) | other | **양쪽 모두 병렬** (안전망) |

### 3. Reviewer 에이전트 dispatch

scope 에 맞춰 Task 도구의 `subagent_type` 으로 sub-agent 호출:

- `webAdmin` → `webAdmin-reviewer` 1회
- `appUser` → `appUser-reviewer` 1회
- `packages` · `mixed` · `other` → **`webAdmin-reviewer` + `appUser-reviewer` 를 단일 메시지에서 병렬 호출** (Task 두 블록)

각 호출의 prompt 에는 다음을 포함:

1. **변경 범위 요약** (`git diff --stat` 출력)
2. **변경 파일 목록**
3. **`git diff HEAD` 본문** — 너무 길면 핵심 도메인 위주로 잘라서 전달 (그래도 reviewer 가 Read 도구로 추가 파일 열람 가능)
4. **사용자가 명시한 리뷰 초점** (있으면 — 예: "인증 흐름만 봐줘", "Phase 4 위반만 잡아줘")

### 4. 결과 합치기 / 출력

각 reviewer 에이전트의 출력 (🔴 블록 / 🟡 권장 / 🟢 참고 / ✅ 잘 된 점) 을 그대로 사용자에게 출력한다.
양쪽이 모두 호출되면 두 결과를 **각각 분리된 섹션** 으로 보여주고, 마지막에 **합계 Verdict** 한 줄 추가:

```markdown
## 🤖 로컬 리뷰 종합

- webAdmin-reviewer: Verdict=PASS / WARN / BLOCK
- appUser-reviewer:  Verdict=PASS / WARN / BLOCK
- **종합**: PASS / WARN / **BLOCK** ← 한쪽이라도 BLOCK 이면 BLOCK
```

### 5. 후속 행동 안내

- **BLOCK 항목이 있으면**: "수정할까요?" 라고 사용자에게 묻고, 승인하면 차례로 Edit 으로 패치 적용 후 다시 `/review` 권유
- **WARN 만 있으면**: 사용자가 머지를 원하면 그대로 진행, 권장사항만 안내
- **PASS**: "리뷰 통과 — 안심하고 PR/MR 올려도 됩니다" 안내

## 원칙

- 이 커맨드는 **읽기 + 분석 전용**. 코드 수정은 BLOCK 발견 시 사용자 승인 후 별도 단계에서 진행
- BLOCK 항목은 **반드시 수정 후** PR/MR 올리기 전에 다시 `/review` 돌리기 권장
- CI 가 같은 룰로 한 번 더 검증하므로 **로컬에서 BLOCK 을 잡아두면 머지 차단 사고 방지**
- 룰 자체는 **절대 여기서 수정하지 말고** `fe/.claude/agents/{webAdmin,appUser}-reviewer.md` 를 직접 편집 (compound 절차 따라)

## 금지

- "전반적으로 좋습니다" 같은 비어있는 코멘트 — reviewer 에이전트의 카테고리(🔴/🟡/🟢/✅) 형식을 그대로 따른다
- 룰에 없는 개인 취향 코멘트 — 추가 의견은 사용자가 명시 요청한 경우에만
- BLOCK 판정을 임의로 WARN 으로 다운그레이드 (역도 안 됨) — reviewer 에이전트 결과를 그대로 신뢰
