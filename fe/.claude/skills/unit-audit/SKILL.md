---
name: unit-audit
description: |
  Use when auditing a single webAdmin feature unit (사이드바 서브메뉴 단위) for
  spec↔code consistency. Triggers: "/unit-audit <키>", "유닛 감사", "<유닛> 검증해줘",
  "이 화면 스펙 맞는지", "필드 리네임 검사".

  P1 (deterministic only): registry 좌표 로드 → 계약 게이트 확인 → 엔드포인트 derive →
  필드 1:1 추적(리네임 검출) → docs 정합. Figma 시각 대조(P2)는 registry 에
  figma 노드가 채워진 유닛에서만 — 정본 .claude/knowledge/design-qa.md.
---

# 유닛 감사 (webAdmin feature unit audit)

> **정본 설계**: [`playbook.md`](./playbook.md) (§1 단계·§3 위임맵) — 이 스킬은 그 실행기. (스킬 동거)
> **좌표 SSOT**: [`registry/unit-registry.yaml`](../../../registry/unit-registry.yaml) (프로젝트 루트 — 스킬과 분리, 독립 실행).
> **원칙 (정확도 = tsc 역할 먼저)**:
> 1. **결정적 검출이 1단계, AI 는 그 위에서만**(openapi-sync 의 tsc 처럼). `impl-scan.mjs` 가 코드 존재·배선을 0토큰으로 판정 → **구현됨은 AI 가 안 본다**.
> 2. **기본값 = 구현됨.** "미구현/결함" 주장은 **부재 증거(file:line) 필수** — "기획에 있는데 코드에 없다"만으론 불충분(코드 진짜 부재 + 서버위임·de-scope 아님 확인).
> 3. **프로토타입 렌즈**: 기능 부재만 차단. 카피·검증·취소확인·플로우 세부·design-stale = **비차단 디테일**(🔴 금지). [[feedback-prototype-impl-audit-lens]]
> 4. 정본 계층: 코드+@repo/api+서버 = "빌드됐나"의 진실 / 기획·디자인 = 참고(stale 가능). 산출물 = **미해결 큐만**(점수·완료표기 금지).

## 입력

`/unit-audit <유닛키>` — 키는 registry/unit-registry.yaml 의 한글 메뉴명 (예: `구성원관리`, `교통편관리`, `일정관리`).

1. `registry/unit-registry.yaml`(프로젝트 루트) 에서 해당 키 행을 Read → `route`/`code`/`api`/`docs`/`e2e`/`figma` 좌표 로드.
2. 키가 없으면 유닛 목록을 보여주고 멈춘다 (추측으로 다른 유닛 감사 금지).

## 실행 (P1 — 결정적)

### Step 0 — 구현 현황 결정적 스캔 (먼저·0토큰)

```bash
node .claude/skills/unit-audit/impl-scan.mjs <유닛키>     # 인자 없으면 전체 · --changed 면 변경분만
```

- 출력 3구간: **구현됨**(코드 실존+api배선+route등록+stub없음 — *AI 가 읽지 않는다*) · **AI큐**(휴리스틱 의심: api 미import·**route 미등록(routeTree 부재)**·인터랙션 있는데 데이터호출 0(목업)·TODO/목업 마커) · **부재**(파일 없음 = 유일한 결정적 "미구현").
- AI큐는 스캐너가 **결정적으로 자동 반박 후 잔존분만**(폴더 전체에서 `@repo/api`·`useMutation`/`useQuery`·`mutate(` 호출 있으면 "목업 의심" 자동 폐기, route 는 `routeTree.gen.ts` 조회) — AI 가 받는 큐의 정밀도가 이미 높다.
- **AI 는 AI큐·부재 surface 의 파일만 Read** 한다(=토큰 절약). 구현됨은 그대로 "구현됨"으로 보고.
- **AI큐 확정 절차(반박)**: 후보마다 Grep 으로 **반증 시도** — 컴포넌트/핸들러/route/API 호출이 실재하면 폐기(휴리스틱 오탐). 빈 핸들러·하드코딩·미배선이 file:line 으로 확인될 때만 "목업/부분"으로 남긴다. 단일 AI 추측으로 "미구현" 선언 금지.
- 토큰 더 절약: 재감사는 `--changed`(git diff 가 닿는 surface 만). 전체는 신규/대개편 때만.
- **증거 티어(L5)**: 출력이 `proven(E2E통과) > verifiable(E2E스펙有) > static(코드만) > ai(확인필요) > missing(부재)` 로 정렬. 약한 ai 추측을 강한 사실처럼 보고 금지 — 발견마다 증거 강도 명시.
- **E2E 검증(L1)**: registry `e2e:` 스펙이 `webAdmin/e2e/` 에 있으면 verifiable(✅). 실제 통과까지 보려면 `pnpm e2e -- --reporter=json > r.json` 후 `--e2e-results=r.json` → proven(✅✅). "코딩됨"보다 강한 "동작 증명".
- **캘리브레이션(L6)**: `--calibrate` 가 `calibration.json`(사용자 확인 ground-truth) 과 대조해 정밀도 출력. 새로 확인된 사실(예: "이 화면 구현됨"/"목업")은 calibration.json 에 추가 → 회귀 방지·정확도 측정 가능.

### Step A — 계약 게이트 (전제 확인)

1. `scripts/output/api-openapi-verify.md` 에서 유닛의 `api` 모듈 행이 mismatch 0 인지 확인. 파일이 오래됐으면(서버 배포 후) `pnpm openapi` 재실행.
2. mismatch 가 있으면 **여기서 멈추고 보고** — 계약이 틀어진 상태의 코드 감사는 무의미.

### Step B — 구현층: 엔드포인트 derive + 필드 1:1 추적 (핵심)

1. **엔드포인트 derive**: `code` 폴더(`webAdmin/src/features/...`)의 훅들이 import 하는 `@repo/api/<module>` 함수 → `packages/api/src/modules/<module>.ts` 에서 실제 POST URL 확인. *결과를 registry 에 저장하지 않는다* (좌표만 저장 원칙).
2. **조회 리네임 검출**: entities 조회훅에서 서버 응답 타입(`@repo/api`) 필드 → FE 소비 지점까지 추적. 서버 필드명과 다른 이름으로 재노출하는 지점을 모두 기록 — `conventions.md` §서버 필드 직소비 위반(허용 3종: UI 컴포넌트 계약·다중 소스 정규화 모델·파생 필드 제외). 2026-06 일괄 정렬 완료 — 신규 유입 감시가 목적.
3. **mutation/payload 검증**: features 훅의 폼값 → 요청 body 매핑. 서버 필드명 그대로인지, `?? ''` 빈 문자열 폴백·임의 가공 없는지. `webAdmin/CLAUDE.md` mutation 규칙(낙관적 업데이트 금지·store null guard·전역 onError) 대조.
4. **"1함수 1엔드포인트" 검증**: 훅 이름이 별도 API 처럼 보이지만 실제는 다른 함수를 재호출+클라 가공인 케이스(예: `useGetEventRoomCardList`→`getEventRoomList`) 식별. 가공이 *클라이언트 표시 한정*인지 확인.
5. 깊은 컨벤션 점검이 필요하면 `webAdmin-reviewer` 에이전트를 유닛 `code` 폴더 스코프로 위임 (diff 아닌 전수). ⚠️ 리뷰 에이전트는 파일을 수정할 수 있음 — dispatch 후 `git diff` 확인.

### Step E — docs 정합 (글로벌 SSOT 기준)

> registry 의 per-unit `docs:` 앵커는 제거됨(2026-06-16 — coarse·중복·좌표 아님). docs 정합은 **글로벌 SSOT** 로만 본다.

1. 필드/계약 = `scripts/output/api-openapi-verify.md` + [`.claude/knowledge/api.md`](../../knowledge/api.md). 컨벤션/구현룰 = [`webAdmin/docs/ARCHITECTURE.md`](../../../webAdmin/docs/ARCHITECTURE.md)(도메인 섹션) + [`.claude/knowledge/conventions.md`](../../knowledge/conventions.md). 어긋나면 **소스가 정본**(fe/CLAUDE.md 원칙 3).

### (P2, opt-in) Step C·D — Figma 대조

registry 의 `figma.design`/`figma.planning` 이 TODO 가 아닐 때만:
- `get_screenshot`/`get_design_context`(node-id) → 화면·정책 대조. node-id 깨짐 → screenCode 로 page `get_metadata` 재해석.
- **AI 판정은 비차단 제안** — 픽셀/토큰 diff 메커닉은 `.claude/knowledge/design-qa.md` 정본.

## 산출물

```markdown
## /unit-audit <키>
### 구현 현황 (코드 존재 검증) — impl-scan 결과
- 구현됨 N · AI큐 M · 부재 K. (구현됨 목록은 한 줄 요약)
### 미구현·목업 (실제 — 부재 + 반박 통과한 AI큐만)
- [ ] <surface> <파일:라인> — <부재/목업 증거>
### 디테일 (구현됨 · 비차단 · 추후)
- [ ] <파일:라인 or node-id> — <카피 | 검증 | 취소확인 | 플로우세부 | design-stale> (분류)
### registry/문서 정정
- [ ] <좌표 오기 | docs 드리프트>
```

- **부재 + 반박을 버틴 목업/부분만 "미구현"**. 나머지 차이는 전부 디테일/정정(🔴 금지).
- 새로 확인된 figma node-id·e2e 스펙이 있으면 registry/unit-registry.yaml 갱신 (좌표만).
- 반복 발견 패턴은 유닛별 메모/registry 에 반영.

## 결정적 도구 (스킬 동거)

| 도구 | 무엇 | 실행 |
|------|------|------|
| **impl-scan** | 구현 현황(존재·배선·route·목업) + 증거티어 | `node .claude/skills/unit-audit/impl-scan.mjs [키] [--changed\|--calibrate\|--e2e-results=r.json\|--app]` |
| **impl-scan --app** | **appUser(앱)** 판 — `registry/app-unit-registry.yaml` + `appUser/src` + Expo Router `appUser/app/` 라우트 검증 | `... impl-scan.mjs --app [--health]` |
| **impl-scan --health** | registry 구조 검증 — code실존·TODO census·api[]↔import·미커버유닛(reverse coverage). `--app` 와 조합 가능 | `node .claude/skills/unit-audit/impl-scan.mjs --health` |
| **impl-scan --flow** | **네비게이션 플로우** — 유닛별 `navigate/redirect/Link` 타깃 → 이동 페이지 그래프 + ✗미등록(깨진 네비) 검출. 결정적 | `node .claude/skills/unit-audit/impl-scan.mjs [키] --flow` |
| **spec-check** | 구조화 기획(`registry/spec/*.yaml`) ↔ 코드 결정적 대조(필드·문구·규칙). copy=디자인 SoT(카탈로그-aware), rule=기획 SoT. spec-conformance 0토큰 | `node .claude/skills/unit-audit/spec-check.mjs [screenCode]` |
| **spec-check --catalog** | `ko.ts` 문구 카탈로그 위생 전수(스펙 yaml·디자인 fetch 불요) — 죽은키·교차도메인 정확중복(common 승격)·근접중복(교차도메인 d≤2 = 문구 드리프트) | `node .claude/skills/unit-audit/spec-check.mjs --catalog` |
| **render-smoke** | "코딩됐는데 크래시" — 인증=`e2e/domain-pages.spec.ts`, 공개=`e2e/public-routes-smoke.spec.ts` | `pnpm -F webAdmin e2e -- e2e/<spec>` (앱 기동 필요) |

## 관련 실행

- `/unit-e2e <키>` 대용: `pnpm -F webAdmin e2e -- e2e/<registry.e2e>` 직접 실행.
- 전 API 레이어 감사는 `/api-review` (이 스킬은 유닛 1개 수직 절단 전용).
