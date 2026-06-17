# 디자인 QA 자동화 — token diff · Code Connect · 페이지 VR

> 팀 결정(Storybook·Chromatic·Sentry 제외)을 반영한 디자인 QA 자동화 정본. feature-audit 의 **L2 디자인층 도구 정본**이며, registry 의 figma 노드는 *유닛 진입점*, 여기는 *비교 엔진*.

## 원칙

- **AI 는 비교 엔진이 아니다** — vision 모델에 PNG 두 장 던져 "비슷한지" 묻는 방식은 CI 부적합. 판정은 **결정적 diff**(token equality·pixel)·AI 는 diff 결과의 해석·리포트만.
- **Figma = Source of Truth.** 흐름은 Figma → 코드 → 캡처 → Figma 와 diff. (Code to Canvas 는 디자이너 동기화용 — QA 아님)

## 방식 3종 (채택분)

| 방식 | 무엇 | 판정 | 비고 |
|------|------|------|------|
| **B. Token diff (1순위, ROI 최고)** | Figma Variables ↔ `@repo/design-token` equality | 100% 결정적 — CI 게이트 적합 | 공유 패키지라 **web+app 동시 커버**. 오탐 없음 |
| **C'. Code Connect** | Figma 컴포넌트 ↔ `shared/ui` 코드 매핑 (`*.figma.tsx`) | 매핑 자체가 산출물 | agent 가 코드 경로 추측하는 것 방지. MCP `get_code_connect_map` |
| **A'. 페이지 VR (제한적)** | 핵심 3화면(행사·구성원·일정 목록)만 Playwright `toHaveScreenshot` baseline | 픽셀 diff | **데이터 고정(fixture) 필수** — 동적 콘텐츠 오탐. Storybook 격리 없이 페이지 단위라 범위 최소 유지 |

기각: Storybook 컴포넌트 VR(팀 제외 결정)·Chromatic(SaaS 비용·Storybook 의존)·AI vision 단독 판정.

## 더 나은 방식 검토 (2026-06-13 객관 판단 — "노드 고유값으로 업데이트마다 변경 비교" 착상 대비)

"Figma 형상관리 고유 키값(node-id/변수)을 추출해 업데이트마다 변경분을 비교해 개발에 반영" 착상을 2026 Figma 실제 기능과 대조하면, **현 방식(MCP `get_variable_defs` + token-diff)이 토큰 레벨에선 ROI 최적이나, 자동 변경감지 자동화는 플랜 티어에 갈린다.**

| 메커니즘 | 무엇 | 플랜 | 현 방식 대비 |
|---|---|---|---|
| **Variables REST API** `GET /v1/files/:key/variables/local` | 전체 변수·컬렉션·모드를 토큰(PAT `file_variables:read`)으로 fetch | **Enterprise 전용** (2026-06 재확인 — Org 도 불가) | Enterprise면 **우월** — 현 Phase 1 블로커(`fileKey` 수동 MCP export)를 nightly fetch 로 제거. 비-Enterprise면 **불가** → MCP 또는 아래 Tokens Studio |
| **Tokens Studio (Figma 플러그인)** + DTCG export | Figma Variables 양방향 import/sync → **DTCG JSON** export → Style Dictionary 로 코드 생성 | **전 플랜** (플러그인, REST API 불요) | 비-Enterprise 의 **진짜 자동화 경로**. 단일출처+생성 모델이라 token-diff 자체를 폐기(아래 §최선의 방법 재검토). 단 디자이너 워크플로 변경 |
| **Webhooks V2** `LIBRARY_PUBLISH`·`FILE_UPDATE` | 디자인 변경 시 푸시 → diff CI 자동 트리거 | Org/Enterprise | "업데이트마다 비교" 착상의 정답 트리거. 단 플랜 의존 — 없으면 MR/nightly cron 으로 대체 |
| **Version history** `GET /v1/files/:key/versions` | 버전 목록(생성순) | 하위 플랜도 가능 | **노드 단위 의미 diff 는 미제공** — 버전 식별만. 실제 비교는 자체 export 스냅샷 diff 필요(=token-diff/VR 와 동일 엔진) |
| **node-id 단위 변경 추적** | 특정 노드의 속성 변경 자동 감지 | — | Figma API 가 노드-레벨 시맨틱 diff 를 주지 않음. **Code Connect(Phase 2)가 그 역할** — 컴포넌트↔코드 바인딩으로 "이 컴포넌트가 바뀌면 이 코드" 경계를 만든다 |

**권고**:
1. **선결 = 플랜 티어 확인.** Enterprise 면 Phase 1 을 **Variables REST API nightly + `LIBRARY_PUBLISH` webhook** 로 격상(수동 export 제거, 진짜 자동 변경감지). 아니면 현 MCP + token-diff 유지(ROI 최적, 추가 비용 0).
2. **착상의 "노드별 변경 추적"은 토큰은 token-diff, 컴포넌트는 Code Connect 로 분담** — Figma API 단독으로 노드 시맨틱 diff 를 얻는 경로는 없다(2026 기준). 새 도구 신설 불요.
3. version-history API 는 "무엇이 언제 바뀜" 식별엔 쓰되, 비교 엔진은 결국 token-diff/VR(이미 채택) — 중복 신설 금지.

## 최선의 방법 재검토 (2026-06-14) — "diff 로 잡기" vs "generate 로 원천차단"

> 질문: token-diff CI 게이트가 정말 최선인가? **결론 3줄**: ① **차단 게이트는 만들지 말 것**(ROI 부족 + 부분시드 거짓커버리지) — 비차단 리포트까지가 적정. ② 진짜 "최선"은 token-diff 가 아니라 **단일출처 생성**(Tokens Studio→DTCG→Style Dictionary)이나, 이 팀 규모·토큰 안정성에선 **도입 트리거 전까진 보류**가 합리적. ③ 같은 자동화 예산이면 **Code Connect 가 token-diff 보다 레버리지가 높다**.

### 1. 근본 구분 — 우리는 "두 출처 + 사후 대조" 모델

- 현재: Figma Variables(디자이너) + `@repo/design-token` **수작업 TS**(개발자) = 손으로 관리하는 **두 출처**. token-diff 는 둘이 어긋났는지 **사후 검출**만 하고, 어긋남 자체를 막지 못한다.
- 현업 표준(2026): **단일 출처 → 생성**. 토큰을 한 번만 저작(Figma 안 Tokens Studio 또는 DTCG JSON)하고 **Style Dictionary** 가 코드 토큰(TS·preset)을 **생성**. 출처가 하나라 **diff 자체가 불필요**(드리프트 구조적 불가).
- ⇒ token-diff 는 "수작업 두 출처" 전제 위에서만 의미 있는 **임시 안전망**. 더 나은 길은 그 전제를 없애는 것.

### 2. plan-tier 블로커 정정 — Enterprise 아니어도 진짜 자동화 가능

위 §더 나은 방식 검토는 "Enterprise=REST API / 아니면 MCP 수동"으로만 갈랐는데 **비-Enterprise 선택지를 과소평가**했다. 비-Enterprise 도 **Tokens Studio(전 플랜 플러그인)** 로: Figma Variables 양방향 sync → **DTCG JSON**(W3C 포맷, **2025-10 stable 1.0** 도달 — SD·Tokens Studio·Figma·Sketch·Framer 등 10+ 툴 지원) export → Git 커밋 → CI 에서 **Style Dictionary** 가 코드 생성. **Enterprise REST API 없이도 단일출처+생성+CI 가 성립**한다. plan-tier 는 *REST API 직접 fetch* 매끄러움만 가르고, **자동화 가능 여부 자체를 가르지 않는다**.

### 3. 이 팀(1 FE 리드 + 1 위임)에 ROI 가 있나 — 객관 판단

생성 파이프라인은 "교과서 정답"이나 비용도 실재: ① 디자이너가 **Tokens Studio 로 저작**(워크플로 변경·디자이너 동의/학습) ② **Style Dictionary 빌드 단계** 추가(현 tsup preset 생성 로직 재작성) ③ 토큰 셋이 **작고 안정적**(colors·gray 4단계·radius·typography 소수, FE 소유·변동 드묾) ④ 이미 **guardian**(arbitrary `rounded-[...]`·하드코딩 hex·gray 역방향)이 코드 내부 드리프트를 막음. ⇒ **현 ROI**: 토큰이 작고·안정·FE 소유인 동안은 **수작업 TS + 비차단 diff 체크포인트**가 비용 대비 최선. 생성 파이프라인은 **디자인 토큰 churn ↑ / 디자이너가 토큰 소유 희망 / 멀티브랜드·다크모드 스케일** 시 트리거. 그 전엔 over-engineering.

### 4. token-diff 위치 조정

- **차단(blocking) 게이트 ✗** — (a) 부분 시드(9키)면 거짓 커버리지, (b) 전체 export 해도 "수작업 두 출처 사후 검출"이라 차단을 정당화하는 ROI 아님.
- **비차단 체크포인트까지 ○** — MR 에서 diff 리포트 아티팩트로 "어긋남 가시화"만(코드/Figma 중 어느 쪽이 맞는지는 자동 판정 불가, 사람이 결정).
- 진짜 가치를 원하면 token-diff 를 키우지 말고 **생성 파이프라인으로 갈아타는 게 정답**(그 시점 diff 폐기).

### 5. 우선순위 재고 — Code Connect 가 더 높은 레버리지

- 이 팀은 이미 **Figma MCP** 로 design-to-code(`appUser-device-tester`·`/dt`·`unit-audit` 의 figmaNode spec 대조)를 한다. 이 흐름의 **정확도는 Code Connect 가 좌우**(컴포넌트↔코드 바인딩이 있어야 MCP 가 올바른 코드를 가리킴).
- 토큰은 작고 guardian 이 지키는 반면 **컴포넌트 드리프트**(variant·prop 누락)는 현재 무방비 ⇒ token-diff 보다 **Code Connect(Button→Input→Dialog)** 가 design-to-code 정확도·리뷰 자동화에 더 기여.
- **권고 우선순위**: ① guardian(완료·상시) → ② ~~Code Connect 파일럿~~ **(플랜 막힘 — 아래)** → ③ token-diff **비차단** 체크포인트(저비용 유지) → ④ (트리거 시) **Tokens Studio→DTCG→Style Dictionary 생성** → ⑤ VR(최후·flaky 비용).

> ⚠️ **Code Connect = Figma 플랜 막힘 (2026-06-16 실측, 재시도 금지)**: `get_code_connect_*` MCP 호출 시 Figma 서버가 **"Developer seat in Org/Enterprise plan"** 요구. 회사 Figma 팀("핀게이트 기획 산출물")이 **Professional(pro) 티어**라 불가 — **Dev seat 보유해도 팀 티어가 pro면 안 됨**(seat 아닌 plan 문제). **MCP는 전달 브리지일 뿐, Code Connect는 Figma 서버 유료 기능이라 MCP로 우회 불가.** (단 get_screenshot·get_metadata·get_design_context·get_variable_defs 등은 pro에서 정상.) 대안: pro 동안은 **MVP**(스크린 registry node + scramble-check + screenshot 검증) 또는 plan-free **repo-owned component-map**(generation 워크플로 생길 때만). Enterprise 업글 시 재검토.

## 실행 계획

### Phase 1 — Token diff

> **엔진 완료**: `scripts/design-token-diff.mjs` (`pnpm design-token-diff`) — 토큰 leaf `.ts` 를 TS 트랜스파일→import 로 평가값 추출 ↔ `MAPPING` SSOT(코드 내, §매핑 표 기준, gray 방향 반영) 로 Figma 키 정규화 equality. mismatch·코드경로깨짐 → exit 1, 레퍼런스 미수록=PENDING·미정의=UNMAPPED(비차단). Figma 레퍼런스 = `registry/design-token-figma.json`. guardian(코드 내 arbitrary·hex 스캔)과 역할 분리됨.

**남은 작업**:
1. **Figma fileKey 확보 → 전체 export** (fileKey 2026-06 셋째 주 등록 예정): 현재 `design-token-figma.json` 은 design-qa.md §매핑 문서값만 담은 부분 시드(9키). MCP `get_variable_defs`(또는 디자이너 Tokens-Studio export)로 전체 변수 받아 교체하고, `MAPPING` 행을 그에 맞춰 확장. (선행 결정 §2 와 동일 의존)
2. **CI `verify_design_tokens`** (MR trigger, **비차단 리포트만**) — diff 결과를 아티팩트로 남겨 어긋남 가시화. **차단 게이트는 보류** — §최선의 방법 재검토 §4: "수작업 두 출처 사후 검출"이라 차단을 정당화하는 ROI 가 없고(+ 부분 시드면 거짓 커버리지), 진짜 자동화는 token-diff 확장이 아니라 §최선의 방법 재검토 §2 의 **생성 파이프라인**(Tokens Studio→DTCG→Style Dictionary)으로 가야 한다.

### Phase 2 — Code Connect (2~4일, design-token 안정 후)
- `*.figma.tsx` — Button(8 variant×3 size) → Input → Dialog 순. MCP `send_code_connect_mappings` 게시
- Figma variant enum ↔ cva variant 합의 표 필요 (Design+FE)

### Phase 3 — 페이지 VR (3~5일, 선택)
- `webAdmin/e2e/visual/*.spec.ts` — 핵심 3화면 baseline, `maxDiffPixelRatio 0.01~0.03`, Docker 폰트 고정
- baseline 갱신 워크플로(`--update-snapshots`) 합의 후 — flaky 관리 비용이 트리거

## Figma Variables ↔ design-token 매핑 (초안 — diff 스크립트 SSOT 로 고정)

| Figma Variable | 코드 | 현재값 |
|---|---|---|
| `color/primary` | `colors.primary.DEFAULT` | `#11C5A7` |
| `color/gray-1`…`gray-4` | `colors.gray[1..4]` | `#999999`(밝음)…`#1A1A1A`(어두움) |
| `radius/sm`·`md` | `radius.sm`·`md` | 4·8 |
| `text/body-3` | typography body-3 | 14px/semibold |

## 한계·오탐 관리

| 원인 | 대응 |
|------|------|
| Pretendard OS별 렌더 차 | Docker 고정 이미지 + diff ratio 여유 |
| 동적 그리드 데이터 | fixture 고정 (VR 전제조건) |
| `rounded-[...]` arbitrary | guardian 선행 차단 |
| appUser dist stale | 토큰 변경 후 `pnpm build:common` |
| primary gradient (단색 Figma vs CSS gradient) | gradient stop 비교 규칙 별도 합의 |

## 선행 결정 (착수 전 팀 확인)

1. **Figma 플랜 티어** (분기점) — Enterprise 면 Variables REST API nightly + webhook(§더 나은 방식 검토) 가 export 방식의 정답이고 fileKey 수동 export 불요. 비-Enterprise 면 MCP `get_variable_defs` 수동/Dev Mode 1회 또는 Tokens-Studio JSON.
2. **Figma fileKey** 확보 (registry `meta.figmaFiles` TODO 와 동일 의존 — 비-Enterprise MCP 경로일 때만 필요)
3. VR(Phase 3) 채택 여부 — Phase 1·2 가치 확인 후
