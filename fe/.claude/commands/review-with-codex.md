---
description: "appUser 변경분에 한해 Claude appUser-reviewer + Codex(GPT-5.4-mini) 2nd opinion 으로 병렬 리뷰. webAdmin/packages 변경은 처리하지 않음."
---

인덱스: [`.claude/README.md`](../README.md)

# /review-with-codex — appUser 듀얼 모델 코드 리뷰

**appUser 변경분 전용** 듀얼 리뷰 커맨드. 동일 코드를 **Claude Sonnet (appUser-reviewer)** 과 **GPT-5.4-mini (appUser-codex-reviewer)** 가 독립 평가하여 한쪽이 놓친 이슈를 다른 쪽이 잡을 확률을 높인다.

> **이 커맨드는 `/review` 를 대체하지 않는다.** 기존 `/review` 는 그대로 유지 — CI `review:ai` 잡과 동일 룰 보장 (webAdmin·appUser 모두 다룸).
> 본 커맨드는 **appUser 의 고위험 PR · 큰 변경 · 교차 검증이 필요한 시점** 에 선택적으로 사용한다.

## 적용 범위 (엄수)

- ✅ **`appUser/**` 변경에만 동작**
- ✅ **`packages/**` 변경의 appUser 영향 한정 검토** (예: `@repo/api`·`@repo/common-code`·`@repo/design-token`·`@repo/icons` 변경이 appUser 에 미치는 영향)
- ❌ **`webAdmin/**` 단독 변경은 처리하지 않음** — `/review` 를 사용
- ❌ **CI/문서/설정만 변경** — `/review` 사용
- ⚠️ **혼합 변경 (appUser + webAdmin)** — 본 커맨드는 **appUser 부분만** 리뷰. webAdmin 부분은 별도로 `/review` 권유

## 언제 쓰나

| 상황 | 권장 |
|------|------|
| appUser 작은 버그 픽스·로컬 sanity check | `/review` 만으로 충분 |
| **appUser 큰 리팩터링·여러 feature 동시 변경** | `/review-with-codex` |
| **appUser 인증·결제·Step 플로우·토큰 갱신 등 고위험 경로** | `/review-with-codex` |
| **appUser `/review` 통과 후 머지 전 한 번 더 확인** | `/review-with-codex` |
| webAdmin 단독 또는 webAdmin 포함 혼합 | `/review` (본 커맨드 부적합) |

## 순서

### 1. 변경 범위 확인 및 사전 게이트

다음 명령을 병렬로 실행:

```bash
git status --short
git diff --stat
git diff HEAD
git ls-files --others --exclude-standard   # untracked
```

> 분기점 비교가 필요하면 `git diff $(git merge-base HEAD origin/develop)..HEAD`.

**사전 게이트**:
- 변경 파일 중 `appUser/**` 가 **하나도 없으면** → 본 커맨드 즉시 중단하고 `/review` 사용을 안내
- `webAdmin/**` 가 섞여 있으면 → 사용자에게 "webAdmin 부분은 본 커맨드 범위 밖. 별도로 `/review` 권장" 고지 후, appUser 부분만 진행
- `packages/**` 가 섞여 있으면 → appUser 영향 관점에서만 검토한다고 명시

### 2. 변경 파일 분류

- **리뷰 대상**: `appUser/**` 의 변경·신규·삭제 파일 + `packages/**` 의 appUser 영향 파일
- **untracked appUser 신규**: `git ls-files --others --exclude-standard | grep '^appUser/'` — diff 에 안 잡히므로 별도 통보 필수
- **범위 밖**: `webAdmin/**`, 그 외 — 리뷰 프롬프트에서 명시적으로 제외

### 3. 에이전트 dispatch (단일 메시지 내 **병렬**)

다음 두 에이전트를 **단일 응답의 두 Task 블록** 으로 동시 호출:

- `appUser-reviewer` (Claude Sonnet — 1st opinion)
- `appUser-codex-reviewer` (Codex GPT-5.4-mini via MCP, `profile: "review"` — 2nd opinion)

각 dispatch 의 prompt 에는 다음을 포함:

1. **변경 범위 요약** (`git diff --stat` 의 appUser 부분만)
2. **변경 파일 목록** + **untracked appUser 신규 파일 목록**
3. **`git diff HEAD` 본문 중 appUser 부분만** (너무 길면 핵심 위주로 잘라 전달 — reviewer 가 Read 로 추가 열람 가능)
4. **사용자가 명시한 리뷰 초점** (있으면)
5. **명시적 제외 범위**: webAdmin/CI/문서 등은 평가하지 말 것

### 4. 결과 합치기 / 출력

각 에이전트의 출력(🔴 BLOCK / 🟡 WARN / 🟢 INFO / ✅ 잘 된 점 / Verdict) 을 **각각 분리된 섹션** 으로 보여주고, 마지막에 **종합 Verdict + 모델별 차이 요약** 추가:

```markdown
## 🤖 듀얼 모델 리뷰 종합 (appUser)

| Reviewer | Model | Verdict |
|----------|-------|---------|
| appUser-reviewer        | Claude Sonnet  | PASS / WARN / BLOCK |
| appUser-codex-reviewer  | GPT-5.4-mini   | PASS / WARN / BLOCK |

**종합**: PASS / WARN / **BLOCK** ← 한쪽이라도 BLOCK 이면 BLOCK

### 모델 간 차이 (있을 때만)
- Claude 만 잡은 것: <항목 요약>
- Codex 만 잡은 것: <항목 요약>
- 둘 다 동의: <항목 요약>
```

> **모델 간 차이 섹션** 은 본 커맨드의 핵심 가치 — 어느 한쪽만 잡은 이슈는 특히 주의해서 검토할 가치가 있다.

> webAdmin/혼합/패키지 등으로 본 커맨드 범위 밖 변경이 있었다면, 종합 표 아래에 **"범위 밖 안내"** 한 줄 추가: `> 본 커맨드는 appUser 한정. webAdmin/기타 변경은 /review 로 별도 검토 권장.`

### 5. 후속 행동 안내

- **BLOCK 있으면**: "수정할까요?" 묻고, 승인 시 차례로 Edit 적용 → 다시 `/review-with-codex` (또는 `/review`) 권유
- **WARN 만 있으면**: 머지 진행 가능, 권장사항 안내
- **PASS**: "두 모델 모두 통과 — 안심하고 PR/MR 올려도 됩니다" 안내
- **모델 간 의견 충돌**: 양쪽 근거를 사용자에게 보여주고 판단 위임 — 자동으로 어느 한쪽을 채택하지 말 것
- **webAdmin 부분이 남아있는 경우**: `/review` 추가 실행 권유

## 원칙

- 본 커맨드는 **읽기 + 분석 전용**. 코드 수정은 BLOCK 발견 시 사용자 승인 후 별도 단계
- 두 모델의 결과를 **임의로 통합·요약하지 말 것** — 각각 분리해서 보여주고, 차이만 별도 섹션으로 요약
- 룰은 `appUser-reviewer.md` 와 `appUser-codex-reviewer.md` 가 정본. 본 커맨드에서 새 룰 추가 금지
- **Codex 호출은 항상 `profile: "review"` (read-only sandbox)** — `appUser-codex-reviewer` 가 강제. 본 커맨드도 이 제약을 지킨다
- **webAdmin 리뷰는 본 커맨드 책임 아님** — 호출 안 되며, 임의로 호출하지도 말 것

## 비용·속도 안내

- Codex 호출 1회 = `gpt-5.4-mini` 추론 1회. 응답까지 보통 30초~2분 소요
- 병렬 dispatch 라 전체 리뷰 시간은 가장 느린 에이전트 기준
- 토큰 사용량은 appUser diff 크기에 비례 — 거대한 PR(50파일+) 은 prompt 를 `git diff --stat` + 핵심 파일만으로 압축

## 금지

- `/review` 가 잘 작동하는 작은 appUser 변경에 본 커맨드 남발 (Codex 호출 비용 낭비)
- 두 모델 결과를 한쪽 모델이 임의로 "검토" 하는 메타-리뷰
- Codex 의 BLOCK 을 Claude 가 "괜찮다" 며 무시하거나 그 반대 — 양쪽 근거 모두 사용자에게 보여줄 것
- **webAdmin 파일을 본 커맨드에서 리뷰하는 행위** — 명시적으로 제외
- **appUser 변경이 0건일 때 본 커맨드 강행** — 사전 게이트에서 중단

## 향후

- 본 커맨드는 appUser 전용으로 유지. webAdmin 측 Codex 리뷰가 필요해지면 별도 `/review-with-codex-admin` 또는 `webAdmin-codex-reviewer` + 본 커맨드 분기 확장으로 처리
- Codex 리뷰 결과의 위양성/위음성이 누적되면 `appUser-codex-reviewer.md` 의 프롬프트 템플릿을 튜닝
