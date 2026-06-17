# 자동화 · 피처 유닛 감사 — 계획

> 프로젝트 자동화 트랙의 **결정 지도** + 피처 유닛 감사(`/unit-audit`) **도입·운영 계획** + app(appUser) **Phase 2** 를 한 곳에.
> **운영 도구는 여기 없다 — `.claude` 에 있다**: 절차/실행기는 [`.claude/skills/unit-audit/`](../.claude/skills/unit-audit/SKILL.md) (`playbook.md`·`SKILL.md`), 좌표 SSOT 는 [`registry/unit-registry.yaml`](../registry/unit-registry.yaml), 시각 QA 메커닉 정본은 [`.claude/knowledge/design-qa.md`](../.claude/knowledge/design-qa.md). 이 문서는 **판단·결정·잔여**만 담고 메커닉은 정본을 가리킨다.
> **자동화 루프 우산**: SoT→스킬→구현 공통 루프·스포크 표는 [`.claude/knowledge/automation-loop.md`](../.claude/knowledge/automation-loop.md), 디자인 토큰 스포크는 [`.claude/knowledge/design-token-sync.md`](../.claude/knowledge/design-token-sync.md)(남은 빌드 = [design-token-sync.md](./design-token-sync.md)). 아래 §A 는 그 위에 **전수 트랙 지도**(enforcement·CI·테스트 포함)를 얹는다.
> **현황**: FE 리드 1 + 앱 기능 위임 1 (웹 QA 마무리 · 앱 기능개발 진행).

## 대원칙

- **하네스 enforcement 가 1순위** — 위임 개발자의 신규 코드가 발산하기 전에 규칙을 박는 게 가장 시간 민감.
- **결정적 > AI 단독 판정** — CI 게이트는 deterministic(lint·tsc·test·token equality). AI 는 탐색·해석·리포트만(vision 비교 단독 판정 금지).
- **ROI 정직** — 1~2인 규모엔 교과서 정답이라도 비용 > 효익이면 보류(over-engineering 경계).

---

## A. 자동화 전수 지도

| # | 트랙 | 상태 | 최선인가 / 결정 | 다음·잔여 | 정본 |
|---|------|------|----------------|----------|------|
| 1 | **enforcement 하네스** (4계층: ESLint · PostToolUse hook · reviewer agent · lefthook/CI) | 상시 | 최선 — 신규코드 발산 차단이 1순위 | 신규 룰은 위반 0 확인 후 ESLint 승격 ([harness-audit.md](./harness-audit.md)) | `fe/CLAUDE.md` · `.claude/` |
| 2 | **CI 검증** (`verify_admin`·`verify_app`·`review:ai`·`e2e_admin`(manual)·`build→deploy`) | 상시 | MR 단계 deterministic 게이트 | — | `.gitlab-ci.yml` · `README.md` |
| 3 | **API 계약 codegen** (`pnpm openapi` fetch+verify+generate, 응답 키 가드) | 진행 (별 세션) | 컴파일타임 드리프트 차단 = 현업표준 정합 | 서버 배포 후 갱신 상시 | `packages/api/README` · `standards-upgrade/README` |
| 4 | **커밋 규약** (commitlint scope L1) | 미도입 (도입 확정·하네스 마지막) | warn-first · CI 없이 · 공지 선행 | 공지 후 `commit-msg` 훅 배선 | `standards-upgrade/04` |
| 5 | **디자인 토큰 / Figma** (guardian + token-diff 엔진) | guardian·엔진 완료 | token-diff **차단 게이트 ✗**(ROI 부족) — 비차단 리포트까지. 최선 = **생성 파이프라인**(트리거 전 보류) | **Code Connect 파일럿**(레버리지 우위) → §B·§D-2 | `.claude/knowledge/design-qa.md` · [`design-token-sync.md`](../.claude/knowledge/design-token-sync.md) |
| 6 | **웹 E2E** (Playwright `ui-event-*`·`ui-company*` + 버그 회귀 가드) | 상시 (QA 폐루프) | 도메인 변이 회귀 deterministic | QA 발견 버그 즉시 spec 고정 | `webAdmin/docs/TESTING-GUIDE` · ROADMAP §0 |
| 7 | **앱 E2E** (agent-device MCP + Maestro) | 앱 안정화·핸드오프 후 | agent-device(AI 탐색) + Maestro(결정적 회귀). **Detox ✗ · agent-browser ✗** | 앱 QA 진입 시 착수 → §G | ROADMAP §4 · §G |
| 8 | **단위 테스트** (jest: webAdmin·appUser·@repo/api) | 상시 | 로직=jest · UI=e2e 분담 | 디렉터리별 커버리지 임계(선택) | `webAdmin/docs/TESTING-GUIDE` |

### 제외 확정 (팀 결정 — 도입 안 함)

**Sentry 등 관측성 SDK** · **Storybook** · **Chromatic** · **Detox** · **agent-browser**(browser-use 류 — RN 네이티브는 DOM 없어 부적합).

## B. "더 좋은 방식 / 도입할 것" 핵심 판단

- **디자인 토큰** — diff(사후 검출) < **generate(원천 차단)**: Tokens Studio → DTCG(2025-10 **stable 1.0**) → Style Dictionary. 비-Enterprise 도 **Tokens Studio 플러그인**으로 가능(Variables REST API 는 Enterprise 전용이라 우회). 단 이 팀 규모·토큰 안정성엔 **디자인 churn / 디자이너 토큰 소유 / 멀티브랜드·다크모드 스케일** 트리거 전 보류. 같은 예산이면 **Code Connect 가 token-diff 보다 레버리지 우위**(이미 쓰는 MCP design-to-code 정확도·컴포넌트 드리프트). → 정본 [`design-qa.md`](../.claude/knowledge/design-qa.md) §최선의 방법 재검토.
- **API 계약** — `openapi-typescript` codegen = 현업표준 정합, 유지.
- **회귀 판정** — 결정적(jest·Playwright·token equality) 우선, AI(`appUser-device-tester`·`/dt`·`/unit-audit`)는 탐색·기획 의도 대조 보조.
- **에러 문구(참고)** — API 에러 = 서버 message 그대로(무폴백), 네트워크/404·5xx 만 FE. 자동화는 아니나 "단일 출처(서버)" 원칙 동일. → `.claude/knowledge/conventions.md` §mutation.

## C. 우선순위 (지금 → 나중)

1. (상시) 웹 QA + 버그 회귀 E2E 고정 — 유닛 감사 registry 채우기와 동시
2. **commitlint** 도입(하네스 마지막 piece, 공지 선행)
3. **Code Connect 파일럿**(Button→Input→Dialog) — token-diff 보다 레버리지 우위
4. token-diff 는 **비차단 체크포인트**로만(차단 게이트 보류)
5. (트리거 시) 디자인 토큰 **생성 파이프라인**으로 전환 → 그 시점 token-diff 폐기
6. (앱 안정화·핸드오프 후) 앱 E2E(agent-device + Maestro) · 페이지 VR(최후, flaky 비용)

---

## D. 피처 유닛 감사 (`/unit-audit`) — 도입·운영 계획

운영관리·행사관리 두 도메인을 **서브피처(유닛) 단위로 수직 절단**해, 각 유닛에서 **[기획(Figma) ↔ 디자인(Figma) ↔ 계약(OpenAPI·`@repo/api`) ↔ 구현(`features`)]** 4층 정합을 한 좌표에서 점검한다. 기존 감사 자산(`/api-review`·`/docs-review`·`webAdmin-reviewer`·`design-token-guardian`·`pnpm openapi`)은 전부 *레이어(수평)* 절단 — 이 트랙만 *유닛(수직)* 절단으로 그것들을 부분집합으로 호출하는 오케스트레이션이다.

- **운영 도구(SSOT)**: 좌표 격자 [`registry/unit-registry.yaml`](../registry/unit-registry.yaml)(프로젝트 루트) · 절차/위임맵 [`playbook.md`](../.claude/skills/unit-audit/playbook.md) · 실행기 [`SKILL.md`](../.claude/skills/unit-audit/SKILL.md). 스킬은 **report·plans 를 참조하지 않는 독립 실행** — 좌표는 스킬과 분리(프로젝트 루트).
- **새로 정의하는 SSOT 는 좌표 격자뿐.** 필드 정본·컨벤션 룰·역할 스코프·시각 diff 메커닉은 **참조/위임**(`api-openapi-verify`·`knowledge/api.md`·`ARCHITECTURE`·`webAdmin/CLAUDE.md`·`knowledge/design-qa.md`).

### D-1. 도입 판단 — web 한정 · 얇은 v1 · Figma층 opt-in · app 보류

| 단계 | 무엇 | 팀 진입장벽 |
|------|------|------------|
| **P0 (지금)** | 레지스트리 좌표 시드(web). 팀은 *읽기만* | 평문 1파일 |
| **P1** | `/unit-audit <키>` — **결정적 체크만**(엔드포인트 derive + 필드 리네임 + `pnpm openapi`). 2~3유닛으로 가치 증명 | 명령 1개 |
| **P2** | Figma 층 opt-in — node-id 채운 유닛부터 시각 대조. **비차단 리포트** | 채운 유닛만 |
| **P3** | app(Maestro 등) — app 이 QA 진입할 때 (→ §G) | 보류 |

**팀이 따라오게 하는 4원칙**: ① 결정적부터(거짓양성 0 → 신뢰 적립 후 AI 추가) · ② AI 판정 = 게이트 아닌 제안 · ③ 레지스트리 = 사람이 읽고 고치는 평문 · ④ 진입은 명령 1개.
**지금 도입 말 것(오버)**: 모든 팝업 figma 전수입력 · app 자동화 · AI 감사 CI 강제 · 유닛별 스킬 N개.

### D-2. 자동화 사다리 (게이트 vs 리포트)

| 레벨 | 무엇 | 성격 | CI |
|------|------|------|----|
| **L0 게이트** | `pnpm openapi`(계약) · `lint`(소비 룰) · `type-check` | 결정적, 거짓양성 0 | **merge block** (이미 강제) |
| **L1 리포트** | 유닛별 정적 감사(엔드포인트 derive·필드 리네임·docs 정합) | 결정적+준결정적 | 비차단 리포트 |
| **L1.5 동적** | 유닛 Playwright E2E(`ui-event-*`·`ui-company*`) | 결정적 | 수동/야간(`e2e_admin`) |
| **L2 디자인** | Figma 기획/디자인 노드 ↔ 화면·코드 대조 | **비결정적(AI 판정)** | **비차단 제안만** |

> ⚠️ **AI 판정(L2)을 merge block 으로 박지 않는다.** 깜빡이는 AI 게이트는 팀 신뢰를 깎는다 — *제안*으로. L2 메커닉(token diff·Code Connect·페이지 VR) 정본 = [`design-qa.md`](../.claude/knowledge/design-qa.md).

### D-3. 감사 1회전 권장 순서 (가치 증명)

1. **구성원관리** — 4층 다 있어 데모 적합.
2. **교통편관리** — `WEB_EM_060101_POP` + node `5120:47925` 이미 보유 → Figma 층 즉시 시연.
3. **일정관리/옵션일정** — `WEB_EM_030107_POP` + node `9313:141777` 보유. 계약 가장 복잡.

## E. 우선 검증 큐 (잔여)

> 감사 첫 타깃. 코드·OpenAPI·server-docs 전수 대조 완료 — 잔여 1건만.

- [ ] **`event-participant` 미배선 4함수** — `cancelInvite`·`updateEventParticipantDetail`·`downloadExcelEventParticipantList`·`uploadExcelEventParticipantInfo` 소비처 0(OpenAPI엔 4개 모두 활성). dead surface 아님 — **미래 화면(참가자 상세 수정·초대 철회·목록 다운로드·정보 업로드) 의도인지 기획 확인만 잔여**. (계약 有·소비처 無 전체 인벤토리: [`api-ready-inventory.md`](./api-ready-inventory.md))

## F. 확장 비전 — QA 시트 폐루프 (Phase 3 north star)

레지스트리의 진짜 ROI: **QA 시트 ↔ 코드 ↔ 디자인을 잇는 조인 키**가 곧 registry. QA 행이 "어느 유닛"인지만 달려 있으면 코드 좌표·figma·api 가 전부 따라온다.

```
QA시트 intake(키=유닛키/route/screenCode) → triage(자동가능 / 사람필요)
  → [결정적·검증가능만] /unit-audit 컨텍스트로 fix 초안 → L0 게이트(lint·type·test·openapi)+E2E
  → PR → 시트 agent 전용 컬럼에 상태 회신 → 사람 승인 merge
```

**가드(AX 신뢰)**: ① 공유 시트 직접 자동수정 금지 — **agent 전용 상태 컬럼**에만(승인 게이트) · ② **자동 merge 금지**(결정적도 PR 초안까지) · ③ 전제: QA 시트에 유닛 키 컬럼 · ④ intake = Sheets MCP 읽기 또는 CSV export(헤드리스 인증 캐비엇 → CSV 폴백). **지금 깔지 않는다** — P1/P2 신뢰 적립 후.

---

## G. app(appUser) 자동화 — Phase 2

> **web 먼저, app 은 나중.** app 은 아직 기능개발 중 — 지금 깔 게 없다.

### G-1. 현재 app 상태

- **테스트**: Jest 단위테스트만. **E2E·시각 검증 없음**(`appUser/e2e`·`.maestro`·`.detoxrc` 부재 확인). → **동적/시각 검증층이 통째로 갭.** 계약층은 web 과 공유.
- **빌드**: EAS-only. Expo 55 · RN 0.83 · Expo Router · NativeWind v4 · FlashList.

### G-2. registry 가 app 으로 확장될 때 (고유 기여)

| 층 | web 과 공유? | app 확장 방식 |
|----|:---:|------|
| **계약(@repo/api)** | ✅ 완전 공유 | `pnpm openapi` 게이트가 공통 모듈 커버 → **app 계약층 추가작업 0** |
| **공통코드·디자인토큰** | ✅ | `@repo/common-code`·`@repo/design-token`(`preset.native.cjs`) 공유 |
| **유닛 키** | 일부 | registry 에 `appCode`/`appRoute` 컬럼 추가. 같은 유닛 키(행사·일정·단체복·옵션)는 양쪽 좌표. today·noti·onboarding·myinfo 는 app 고유 |
| **스킬** | ✅ | `/unit-audit` 무접두(공유) → appCode 좌표만 채우면 동작. web P1/P2 운영모델 이식 |
| **동적/시각** | ❌ 신규 | RN 은 DOM 없음 → 도구는 §G-3 · [`design-qa.md`](../.claude/knowledge/design-qa.md) |

### G-3. 동적 E2E 도구 결정 (확정)

- **AI 에이전트 탐색**(`agent-device` MCP, **iOS 시뮬레이터**) ✅ — dev-time 탐색·스모크. 네이티브 a11y 트리 기반(`accessibilityLabel` 강제가 토대). **CI 게이트 아님**. 이미 보유: `appUser-device-tester` + `/dt`.
- **Maestro** ☑ — 결정적 회귀 필요 시. EAS dev client/preview 빌드 부착. registry 에 maestro flow 포인터 추가(웹 Playwright 스펙과 동형).
- **Detox** ❌ — `detox build` 네이티브 하네스가 EAS-only·Windows 한글경로·iOS=macOS 와 충돌.
- **`agent-browser`(browser-use 류) ❌** — appUser 는 RN 네이티브라 DOM 없음 → 원천 부적합. 네이티브 동적 검증은 `agent-device`(탐색)+Maestro(회귀)가 정답.
- **플랫폼**: `appUser-device-tester` 는 **iOS 시뮬레이터 전용** — Android(`emulator-5554`)는 agent-device 도구 버그 #564(stale launcher hierarchy)로 비신뢰(요청 시 미실행·보고). iOS 시뮬레이터·Maestro 모두 macOS 필요.

### G-4. 도입 트리거

**app 기능개발 종료 / QA 진입 시점**에 착수. 그 전엔 계약 게이트(공유)만 유지. 도구 우선순위: AI 에이전트(`appUser-device-tester`, iOS 시뮬레이터·기보유) → Maestro(결정적 회귀, 후속).

---

## 정본 · 도구

- **운영 도구**: [`.claude/skills/unit-audit/`](../.claude/skills/unit-audit/SKILL.md) (playbook·SKILL) · 좌표 [`registry/unit-registry.yaml`](../registry/unit-registry.yaml) · 시각 QA [`.claude/knowledge/design-qa.md`](../.claude/knowledge/design-qa.md)
- **전체 작업 순서**: [`./ROADMAP.md`](./ROADMAP.md)
- **규칙·컨벤션**: [`fe/CLAUDE.md`](../CLAUDE.md) · [`.claude/knowledge/`](../.claude/knowledge/README.md) · [`webAdmin/docs/`](../webAdmin/docs/README.md)
