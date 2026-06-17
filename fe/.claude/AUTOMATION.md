# 자동화 시스템 — 개발자 가이드 (fe 모노레포)

> **누구를 위한 문서**: fe 에 합류했거나 검수·동기화 자동화를 처음 보는 개발자(핸드오프 포함).
> 한 장으로 **원리 → SoT 지도 → 도구 실행법 → Figma 연동**을 잡고, 깊은 내용은 각 SSOT 링크로 간다.
> 상위 인덱스: [`.claude/README.md`](./README.md) · 강제 규칙: [`fe/CLAUDE.md`](../CLAUDE.md)

---

## 1. 한 문장 원리

> **결정적 검출기(0토큰·거짓양성 0)가 먼저 판정 → AI 는 잔여만 해석·제안 → 사람이 게이트.**
> 진실의 출처(SoT)가 바뀌면 *같은 루프*를 스킬 1회로 돌린다.

왜 이 순서인가: AI 에게 "두 개가 같냐"를 먼저 물으면 **과대보고**(있는 기능을 결함으로, 디테일을 차단 이슈로)한다. 그래서 `tsc`·스캐너·grep 같은 **결정적 도구가 심판**을 보고, AI 는 그게 못 가르는 *판단*만 맡는다. 이게 이 레포 자동화의 전부다.

```
SoT 변경 → [소스 리더] → [결정적 검출기] → [경계형 자동수정] → [검증] → 사람 게이트
           (스포크별)      (= tsc 역할)      (exact·되돌림가능)  (lint/tsc/재스캔)  (판단만)
```

개념 정본(거버넌스 우산): [`knowledge/automation-loop.md`](./knowledge/automation-loop.md)

---

## 2. SoT 지도 — "무엇이 진실인가"

코드가 다른 무언가와 어긋났을 때 **어느 쪽이 맞는지**의 규칙. 자동화 도구는 전부 이 표를 집행한다.

| 변경 종류 | SoT (정본) | 검출 도구 | 비고 |
|---|---|---|---|
| **API 계약** (필드·URL·에러코드) | 서버 OpenAPI `v3/api-docs` (라이브) | `pnpm openapi` → tsc | server-docs HTML 은 *참고*(behind 가능) |
| **디자인 토큰** color·typography | Figma Variables | `pnpm design-token-diff` · `design-token-guardian` | 공유 패키지라 web+app 동시 커버 |
| 디자인 토큰 radius·shadow·zIndex | **코드** (`@repo/design-token`) | `design-token-guardian` (스캐너) | FE 소유 — Figma 대조 대상 아님 |
| **화면 카피·라벨·alert** | **디자인 시안** | `spec-check` (copy) · `spec-check --catalog` | 카피는 `shared/messages/ko.ts` 카탈로그 경유 |
| **검증규칙·플로우·분기** | **기획** | `spec-check` (rule) · `impl-scan --flow` | |
| **구현 존재·API배선·라우트** | **코드** | `impl-scan` | "코딩됐나"의 정본 = 코드 |
| **좌표** (화면↔코드↔figma↔api) | `registry/*-unit-registry.yaml` | `impl-scan --health` | 좌표만 저장, 구현내용은 derive |

> webAdmin 은 **프로토타입**(기능 구현 여부 확인 단계)이다. 검수의 목적은 "코딩됐는가"이며, 카피·디테일 차이는 *비차단 발견*으로 보고하고 **코드를 임의 수정하지 않는다**.

---

## 3. 도구 치트시트 (fe 루트에서)

| 도구 | 한 줄 | 실행 | 정본 |
|---|---|---|---|
| **openapi-sync** | 서버 계약 변경 → `@repo/api` → 소비처 동기화 | `pnpm openapi` 또는 `/openapi-sync` | [skills/openapi-sync](./skills/openapi-sync/SKILL.md) |
| **design-token-diff** | Figma Variables ↔ 코드 토큰 equality | `pnpm design-token-diff` | [knowledge/design-qa.md](./knowledge/design-qa.md) |
| **impl-scan** | 구현현황(존재·배선·route·목업) + 증거티어 | `node .claude/skills/unit-audit/impl-scan.mjs [키]` | [skills/unit-audit](./skills/unit-audit/SKILL.md) |
| ┗ `--health` | registry 구조검증(code실존·TODO census·api↔import·미커버) | `… impl-scan.mjs --health` | 〃 |
| ┗ `--flow` | 네비게이션 그래프 + 깨진 라우트 검출 | `… impl-scan.mjs [키] --flow` | 〃 |
| ┗ `--app` | appUser 판 (app-unit-registry + Expo Router) | `… impl-scan.mjs --app [--health]` | 〃 |
| ┗ `--changed` / `--calibrate` | git diff 범위 / ground-truth 대조 | `… impl-scan.mjs --changed` | 〃 |
| **spec-check** | 구조화 기획/디자인 ↔ 코드 결정적 대조 | `node .claude/skills/unit-audit/spec-check.mjs [screenCode]` | [registry/spec/README.md](../registry/spec/README.md) |
| ┗ `--catalog` | `ko.ts` 문구 카탈로그 위생(전수) | `… spec-check.mjs --catalog` | 〃 |
| **/unit-audit `<키>`** | 유닛 1개 4층(계약·구현·디자인·기획) 수직 감사 | 슬래시 커맨드 | [playbook.md](./skills/unit-audit/playbook.md) |
| **/api-review** · **/docs-review** | API 레이어 전수 / 문서 정합 | 슬래시 커맨드 | [skills/](./README.md) |
| **/compound** · **/review** · **/dt** | 코드↔문서 정합 / 로컬 리뷰 / 앱 디바이스 테스트 | 슬래시 커맨드 | [commands/](./README.md) |

에이전트(서브에이전트 위임): `design-token-guardian`·`webAdmin-reviewer`·`appUser-reviewer`·`openapi-spec-verifier`·`api-spec-verifier` 등 — 목록 [`.claude/README.md`](./README.md).

### 증거 티어 (impl-scan 출력)

`proven`(E2E 통과, `--e2e-results=` 줄 때) > `verifiable`(E2E 스펙 존재) > `static`(코드만 — "코딩됨"의 천장) > `ai`(반박 grep 통과 후 잔존 = 사람 확인) > `missing`(부재). **정적 천장은 "코딩됨"까지**; 런타임 증명은 E2E 가 한다.

---

## 4. 개발자 워크플로 — 언제 무엇을 돌리나

- **서버 배포됨 / 계약 바뀜** → `pnpm openapi` (또는 "openapi 동기화"). tsc 가 영향 좌표를 전부 찾아준다. 갭은 **삭제 금지·보고**.
- **새 화면 개발** → 코드 작성 + **개발자가 보고 있는 Figma 프레임의 `design`·`planning` node-id 를 registry 에 직접 부착**(route·code 적듯 1줄, §6 forward-link 정책). 카피·규칙이 중요하면 `registry/spec/<screenCode>.yaml` 1개 저작.
- **화면 검수** → `/unit-audit <키>` (결정적 4층) 또는 `impl-scan [키]`.
- **카피 정합** → `spec-check --catalog`(전수, 디자인 fetch 0) + 화면별 `spec-check <screenCode>`.
- **토큰 변경** → `pnpm design-token-diff` + `pnpm build:common`(appUser dist) + `design-token-guardian`.
- **커밋 전** → `pnpm check`(lint+tsc+test). PostToolUse 훅·lefthook·CI 가 이중으로 강제.

---

## 5. 디자인 토큰 — 동작 원리

- **단일 출처**: `packages/design-token/src/tokens/` (colors·typography·radius·shadow·zIndex — spacing 은 Tailwind 기본 스케일 사용, 전용 토큰 없음).
- webAdmin = `preset.js`(src 직접 참조, Vite HMR 즉시) · appUser = `preset.native.cjs`(dist 산출물, `pnpm build:common` 필요).
- **두 출처 사후대조 모델**: Figma Variables(디자이너) + `@repo/design-token`(개발자 TS) = 손으로 관리하는 두 출처. `design-token-diff` 는 둘이 어긋났는지 **사후 검출**만 한다(어긋남 자체는 못 막음 — guardian 이 코드 내부 하드코딩/arbitrary 를 차단).
- **차단 게이트 아님**: diff 는 비차단 리포트(`scripts/output/design-token-verify.*`). 어느 쪽이 맞는지는 사람이 결정.
- 진짜 자동화(단일출처 생성: Tokens Studio→DTCG→Style Dictionary)는 **토큰 churn↑ / 디자이너 토큰 소유 / 멀티브랜드** 트리거 전까진 over-engineering. 상세 판단: [knowledge/design-qa.md](./knowledge/design-qa.md) §최선의 방법 재검토.

---

## 6. Figma 자동연동 — 동작 원리

- **MCP 가 브리지**: `get_screenshot`·`get_design_context`·`get_metadata`·`get_variable_defs` 는 현재 플랜(Professional)에서 정상. node-id 로 원격 조회.
- **fileKey 정본**: [`registry/figma-files.json`](../registry/figma-files.json) — `design`·`planning` 각 단일 파일. **web/app·도메인 구분은 파일이 아니라 node(페이지) 단위**(unit-registry).
- **node-id 부착 = forward-link(개발 시 사람이)**: 신규 화면을 만들 때 개발자가 보고 있는 프레임 id 를 registry 에 적는다. **역추론 매칭 금지** — design 파일은 frame명(screenCode)이 실제 내용과 어긋나는 **스크램블**이 있어, 라벨 신뢰 자동매칭은 오매핑을 양산한다(객실·교통 사례). 의심 시 `get_screenshot` 으로 **내용으로 확정**.
- **Code Connect = 플랜 막힘**: `get_code_connect_*` 는 Figma 서버가 **Org/Enterprise Developer seat** 요구. 현 팀 플랜은 pro 라 불가(seat 아닌 plan 문제, MCP 로 우회 불가). 검증 용도엔 **MVP**(스크린 registry node + screenshot 검증)로 충분. 상세·재시도 금지 근거: [knowledge/design-qa.md](./knowledge/design-qa.md).
- **토큰 동기화**: `design-token-diff` 가 `registry/design-token-figma.json`(Figma Variables 스냅샷) ↔ 코드 토큰을 equality 대조.

---

## 7. registry — 좌표 SSOT

| 파일 | 내용 |
|---|---|
| `registry/unit-registry.yaml` | webAdmin 유닛 좌표(route·code·api·figma·e2e·views) |
| `registry/app-unit-registry.yaml` | appUser 유닛 좌표 |
| `registry/spec/<screenCode>.yaml` | 구조화 기획/디자인 스펙(fields·copy·rules) — `spec-check` 대조 |
| `registry/figma-files.json` | Figma fileKey(design·planning) |
| `registry/design-token-figma.json` | Figma Variables 값 스냅샷 — `design-token-diff` 대조 |

**좌표만 저장한다**(엔드포인트 목록·응답 필드·리네임 의심 같은 *코드에서 derive 되는 사실*은 넣지 않음).

### TODO 와 none 의 뜻 (중요)

registry 필드값은 세 상태다:

- **실제값**(node-id·스펙파일·e2e 스펙) — 부착 완료.
- **`TODO`** = "있어야 하는데 아직 미부착" — **채울 수 있는** 항목(개발자가 부착하거나, 외부 입력 대기). 예: e2e 스펙 미작성, app design fileKey 미제공.
- **`none`** = "**확정 부재** — 이 SoT 에 이 화면이 존재하지 않음" — 채울 게 없는 항목(추측 부착 금지). 예: 공지는 알림톡으로 대체돼 디자인 프레임 자체가 없음, 조직삭제 확인은 인라인이라 전용 프레임 없음.

`impl-scan --health` 의 TODO census 는 `TODO`(액션 가능)와 `none`(확정 부재)을 **분리 집계**한다 — TODO 개수 = 실제 남은 작업, none = 정상 부재(백로그 아님).

---

## 8. 사람 역할 / 자동화 한계선

- **결정적 = 자동, 판단 = 게이트.** 도구가 못 가르는 건 사람이 정한다.
- **개발자** → 하네스(스킬·검출기·registry·스키마) 유지. *하네스가 곧 제품*.
- **디자이너** → Figma 디자인 시스템·화면 저작 + (신규 시) node-id 가 붙을 프레임 확정.
- **기획자** → 구조화 입력(`registry/spec/*.yaml`). 구조화 QA = 자동, 판단 QA = 게이트.
- **현재 외부 블로커**: Code Connect(플랜 티어), 구조화 기획 SoT(회사가 Sheets 외 방식 + 기획 AX 모색 중) — 둘 다 트리거 시 automation-loop 어댑터로 끼운다.

---

## 9. 현재 상태 확인 (전수검사)

상태는 코드에서 매번 derive 한다 — 숫자를 문서에 박지 않는다. 아래를 돌려 현재 스냅샷을 본다:

```bash
node .claude/skills/unit-audit/impl-scan.mjs              # web 구현현황 + 증거티어
node .claude/skills/unit-audit/impl-scan.mjs --health     # registry 구조검증(code실존·TODO census)
node .claude/skills/unit-audit/impl-scan.mjs --flow       # 네비게이션 그래프(깨진 라우트 0 = 정상)
node .claude/skills/unit-audit/impl-scan.mjs --app --health   # appUser 판
node .claude/skills/unit-audit/spec-check.mjs             # 화면별 기획/디자인 ↔ 코드
node .claude/skills/unit-audit/spec-check.mjs --catalog   # 카피 카탈로그 위생(죽은키·중복·드리프트·우회)
```

**정상 신호**: code 실존 N/N · 깨진 네비 0 · 죽은 키 0 · 카탈로그 우회 0. MISS/근접중복/AI큐는 *발견 큐*(프로토타입이라 코드수정 아닌 보고 대상).
