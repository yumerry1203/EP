# `.claude/` — Claude Code 프로젝트 설정

> **fe** 모노레포에서 Claude Code(에이전트·스킬·훅·커맨드)가 따라야 할 프로젝트 전용 자료입니다.  
> **강제 규칙**은 [`fe/CLAUDE.md`](../CLAUDE.md) · [`webAdmin/CLAUDE.md`](../webAdmin/CLAUDE.md) · [`appUser/CLAUDE.md`](../appUser/CLAUDE.md) 가 우선입니다.
>
> 🤖 **자동화(검수·동기화) 처음이면**: [`AUTOMATION.md`](./AUTOMATION.md) — 원리·SoT 지도·도구 실행법·Figma 연동을 한 장으로(개발자/핸드오프용).

---

## 구성

| 경로                         | 역할                                                                                                                             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [`agents/`](./agents/)       | 서브에이전트 프롬프트(역할·체크리스트). Cursor/Task 도구의 에이전트 타입과 이름이 대응됩니다.                                    |
| [`skills/`](./skills/)       | 반복 절차 스킬(`SKILL.md`). 트리거 문구가 description에 정의되어 있습니다.                                                       |
| [`hooks/`](./hooks/)         | PostToolUse — 저장 직후 `eslint --fix`(webAdmin·appUser) · NativeWind 검사(appUser `.tsx`). [hooks/README.md](./hooks/README.md) |
| [`settings.json`](./settings.json) | PostToolUse 훅 등록 정본 (`lint-on-edit.mjs` → `validate-nativewind.mjs` 순) |
| [`commands/`](./commands/)   | 슬래시 커맨드 문서(예: `/compound` 코드·문서 정합, `/review` 로컬 리뷰). `/api-review`·`/docs-review`는 [`skills/`](./skills/) 트리거 |
| [`knowledge/`](./knowledge/) | 주제별 레퍼런스(SSOT 보조, 코드와 불일치 시 **소스 코드·`@repo/api`가 정본**). [knowledge/README.md](./knowledge/README.md)      |

---

## 에이전트 (`agents/`)

| 파일                       | 용도                                                |
| -------------------------- | --------------------------------------------------- |
| `api-spec-verifier.md`     | `@repo/api` ↔ 내부 스펙·knowledge 기록 대조         |
| `openapi-spec-verifier.md` | `@repo/api` ↔ Gateway OpenAPI 라이브 JSON 기계 대조 |
| `appUser-developer.md`     | appUser 기능·버그·UI·API 연동                       |
| `appUser-reviewer.md`      | appUser NativeWind·FSD·`@repo/api` 등 리뷰          |
| `appUser-codex-reviewer.md`| appUser Codex(GPT-5.4-mini) 2nd opinion 리뷰        |
| `appUser-device-tester.md` | appUser iOS 시뮬레이터 디바이스 테스트(스모크·기획대조) |
| `webAdmin-developer.md`    | webAdmin 기능·버그·UI·API 연동                      |
| `webAdmin-reviewer.md`     | webAdmin FSD Phase 4·auth·리뷰                      |
| `design-token-guardian.md` | `@repo/design-token`·토큰 드리프트 전수 점검        |
| `docs-writer.md`           | webAdmin/appUser 문서 작성·갱신                     |
| `rn-expo-senior.md`        | 범용 RN/Expo 조언(프로젝트 비특이)                  |

---

## 스킬 (`skills/`)

| 스킬                                           | 트리거 예                           |
| ---------------------------------------------- | ----------------------------------- |
| [`api-review`](./skills/api-review/SKILL.md)   | API 검증, OpenAPI 대조, 스택 감사   |
| [`docs-review`](./skills/docs-review/SKILL.md) | 문서 검증, docs 동기화, 컨벤션 검증 |
| [`openapi-sync`](./skills/openapi-sync/SKILL.md) | 서버 계약 바뀜, 서버 배포됐어, openapi 동기화 — `pnpm openapi`(fetch+검사+재생성) → tsc 좌표 → 모듈·소비처 수정 |
| [`unit-audit`](./skills/unit-audit/SKILL.md)   | `/unit-audit <유닛키>` — webAdmin 유닛 1개 스펙↔코드 수직 감사 (registry 좌표 기반, P1 결정적) |

## 슬래시 커맨드 (`commands/`)

| 커맨드 | 용도 |
|--------|------|
| [`/review`](./commands/review.md) | 변경분을 Claude reviewer 로 자동 리뷰 (CI `review:ai` 와 동일 룰) |
| [`/review-with-codex`](./commands/review-with-codex.md) | **appUser 전용**. `appUser-reviewer` + Codex(GPT-5.4-mini) 2nd opinion 병렬 리뷰. webAdmin/CI/문서만 변경된 경우 사용 금지 (→ `/review`) |
| [`/compound`](./commands/compound.md) | CLAUDE·docs·knowledge·에이전트/스킬을 코드와 정합화 |
| [`/dt`](./commands/dt.md) | `appUser-device-tester` 로 iOS 디바이스 테스트(스모크·기획대조) 실행 |

---

## 검증 명령 (fe 루트)

`pnpm lint`, `pnpm type-check`, `pnpm type-check:admin:e2e`(webAdmin E2E 스펙 TS), `pnpm test`, 통합 `pnpm check`. 각 스크립트 정의는 루트 및 `webAdmin/package.json`·`appUser/package.json`를 본다(appUser는 `jest` 29.7 · `jest-expo` 55.0.16). 상세: [`fe/README.md`](../README.md), [`fe/CLAUDE.md`](../CLAUDE.md).

### 자동 검증 강제 (PostToolUse / lefthook / CI)

- **Claude Code 세션**: [`hooks/`](./hooks/) PostToolUse — 파일 단위 `eslint --fix` + appUser NativeWind 검사.
- **로컬 git 흐름**: [`fe/lefthook.yml`](../lefthook.yml) — `pre-commit`(staged 파일 eslint --fix) + `pre-push`(`pnpm type-check`). `pnpm install` 시 root `prepare`(`lefthook install`)가 `fe/.git/hooks/` sync.
- **CI (`fe/.gitlab-ci.yml`)**: `verify_admin`(MR, webAdmin lint+packages eslint+type-check+type-check:e2e+test:run) · `verify_app`(MR, appUser type-check+lint+test:run) · `review:ai`(MR). develop/main 은 build/deploy 잡만. 어느 하나라도 실패하면 MR 머지 차단.
