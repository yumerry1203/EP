# 유닛 감사 플레이북 (webadmin-feature-audit)

> 유닛 1개를 **기획↔디자인↔계약↔구현** 4층으로 검증하는 실행 절차.
> 좌표는 [registry/unit-registry.yaml](../../../registry/unit-registry.yaml)(프로젝트 루트 SSOT). **결정적 층 먼저, AI 판정은 비차단 제안.**

---

## 1. 유닛 1개 감사 — 단계별

> 입력: 유닛 키 1개(예 `구성원관리`). registry/unit-registry.yaml 에서 그 행을 읽어 좌표(`route`/`code`/`api`/`docs`/`figma`/`e2e`)를 로드.

### Step A — 계약층 (결정적, 게이트 전제)

1. `api` 모듈이 OpenAPI 게이트를 통과했는지 확인: `pnpm openapi` → `scripts/output/api-openapi-verify.md` 에서 해당 모듈 행이 `mismatch 0` 인지. (이미 통과 전제)
2. 정확한 엔드포인트는 **여기서 derive**: `code` 폴더의 훅이 import 하는 `@repo/api/<module>` 함수 → 실제 POST URL 문자열. (저장 X)
3. 깊은 의심 시 `openapi-spec-verifier` / `api-spec-verifier` 에이전트를 **해당 모듈로 스코핑**해 위임.

### Step B — 구현층: 필드 1:1 추적 (결정적, 사용자 체크 1·2·4 핵심)

1. **조회**: `entities/<domain>/...` 조회훅에서 서버 응답 타입(`@repo/api/types`) → FE 소비. **리네임 발견 시 기록** — `conventions.md` §서버 필드 직소비 기준(허용 3종 제외).
2. **mutation/payload**: `features/.../use*.ts` 에서 폼값 → 요청 body. 서버 필드명 그대로 쓰는지(빈 문자열 폴백·임의 가공 없는지). `webAdmin/CLAUDE.md` mutation 규칙(낙관적 업데이트 금지·store null guard) 대조.
3. **"API 가 명시된 것만 수행"**: 한 api 함수가 1 endpoint 인지, 한 훅이 다른 endpoint 를 재호출해 별 기능처럼 보이지 않는지(예: `useGetEventRoomCardList` → 실제는 `getEventRoomList`). 가공은 *클라이언트 표시 한정*이어야 함.
4. 컨벤션·구현 룰은 `webAdmin-reviewer` 에이전트를 **유닛 폴더 스코프**로 위임(diff 아닌 전수).

### Step C — 디자인층 (Figma 디자인 노드 ↔ 화면·코드, 준결정적/AI)

> **시각 diff 메커닉(pixel·token diff·페이지 VR·Code Connect) 정본 = [`design-qa.md`](../../knowledge/design-qa.md).** 이 트랙은 figma 노드를 *유닛 단위 진입점*으로 제공하고, 비교 엔진은 그쪽을 호출한다(재기술 금지).

1. `figma.design` nodeId 로 `mcp__plugin_figma_figma__get_screenshot` → 디자인 시안 이미지.
2. `get_design_context`(같은 nodeId) → 레이아웃·토큰·텍스트·상태. `design-token-guardian` 와 교차(하드코딩·arbitrary 스캔).
3. 실제 화면: `e2e` 스펙(`ui-event-member` 등)의 스크린샷 또는 dev 서버(`pnpm dev:admin`, `localhost:8001`) + Playwright MCP 로 캡처 → 대조.
4. **AI 판정(일치 여부)은 비차단 리포트.** 차이는 *제안*으로 남긴다.

### Step D — 기획층 (Figma 기획 노드, 반자동)

1. `figma.planning` nodeId 로 `get_design_context`/`get_screenshot` → 정책·문구·분기(예: 「잔여 인원은 가장 많은 옵션으로 자동 배정」 안내, 마감 경과 시 버튼 숨김).
2. 구현(코드 분기·문구)과 대조. 문구 변경·조건 누락 확인.

### Step E — 문서층 (docs 가이드대로, 결정적)

1. `docs` 앵커(`ARCHITECTURE.md#10` 등) ↔ 구현 정합. `docs-review` 스킬 **위임**.
2. 결과: **미해결만** 유닛별 메모에 남긴다. 점수·완료표기·이력 금지(report 규약).

---

## 2. Figma node-id 해석/자가복구 (MCP)

| 상황 | 절차 |
|------|------|
| nodeId 있음 | `get_screenshot` / `get_design_context` 직접 |
| nodeId TODO·깨짐 | `screenCode`(`WEB_EM_*`) 로 재해결: 페이지 node 에 `get_metadata` → 자식 프레임 이름 매칭 → 정확 nodeId 확보 → registry 갱신 |
| 페이지 id만 있음 | `get_metadata`(page) → 자식 열거 → 이름(screenCode)으로 프레임 선택 |
| 표기 혼재 | URL 대시(`9313-141777`) ↔ API 콜론(`9313:141777`) 변환 후 사용 |

> MCP `use_figma` 쓰기 액션은 이 감사에 불필요(읽기 전용: `get_screenshot`·`get_design_context`·`get_metadata`·`get_code_connect_map`).

## 3. 층 → 기존 자산 위임 맵 (복제 금지, 호출만)

| 층 | 위임 대상 | 스코프 |
|----|-----------|--------|
| 계약 | `pnpm openapi` · `openapi-spec-verifier` · `api-spec-verifier` | 유닛 `api` 모듈 |
| 구현/컨벤션 | `webAdmin-reviewer` 에이전트 · `/api-review` Phase3 | 유닛 `code` 폴더 |
| 디자인 토큰 | `design-token-guardian` 에이전트 | 유닛 `code` 폴더 |
| 문서 | `/docs-review` 스킬 | 유닛 `docs` 앵커 |
| 디자인/기획(Figma) | Figma MCP (좌표 제공) + 시각 diff 정본 [design-qa.md](../../knowledge/design-qa.md) | 유닛 `figma` 노드 |

## 4. 실행 스킬 (단일 인자형 — **구현됨**: [`SKILL.md`](./SKILL.md))

> 유닛별 스킬 N개 ❌. 인자 받는 스킬 1~2개로 레지스트리 구동.

```
/unit-audit <키>     # 정적 4층. registry 행 로드 → Step A·B·D·E → 미해결 리포트
/unit-e2e   <키>     # registry.e2e 스펙 실행: pnpm -F webAdmin e2e -- e2e/<spec>
```

- **P1 범위 = 결정적만**: Step A(게이트 확인) + Step B(엔드포인트 derive·필드 리네임) + Step E(docs). 거짓양성 0 으로 신뢰 적립.
- **P2 확장**: `figma.design`/`planning` 채워진 유닛에서 Step C·D 추가(AI 판정, 비차단).
- 스킬 산출물 = **미해결 큐**(감사 계획 우선 검증 큐 형식). 점수·완료표기 금지.
- 스킬 구현 위치: `.claude/skills/unit-audit/SKILL.md` (스코프 무접두 — 현재는 web 전용이나 app 확장 대비). 등록 전 `.claude/README.md` 인덱스 반영.

## 5. 감사 1회전 권장 순서 (가치 증명용)

1. **구성원관리** — uniform 모듈 위치 등 잔여 의심(리네임은 2026-06 §서버 필드 직소비 일괄 정렬로 해소). 4층 다 있어 데모로 적합.
2. **교통편관리** — `WEB_EM_060101_POP` + node `5120:47925` **이미 보유** → Figma 층 즉시 시연 가능.
3. **일정관리/옵션일정** — `WEB_EM_030107_POP` + node `9313:141777` 보유. 계약 가장 복잡(검증).

> 이 3개로 P1·P2 가치를 팀에 보인 뒤, 나머지 유닛 figma node-id 를 채우며 확장.
