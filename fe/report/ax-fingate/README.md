# AX-Fingate — AX 도입 종합 문서

> Fingate(`fe`)에서 진행한 **AI 활용(AX) 자동화 도입**의 전체 기록 — 왜 필요한지, 무엇을 만들었는지, 어떻게 쓰고 구현됐는지. **다른 플랫폼·신규 프로젝트로 이식할 때의 기준 패키지.**

---

## 0. 이 폴더에 뭐가 있나

**HTML (시각 — 대표/팀 보고·브라우저로 열기):**

| 문서 | 내용 |
|------|------|
| **[index.html](./index.html)** | AX 도입 전략 종합 (15+섹션) — 보고용 단일 문서 |
| **[current-state.html](./current-state.html)** | 현재 구현 현황 (as-is) |
| **[roadmap.html](./roadmap.html)** | 빌드 플랜 1·2·3 내역별 |

**Markdown (항목별 분리 — dev·AI·diff 친화, 위 HTML과 동일 내용을 쪼갬):**

| 문서 | 내용 |
|------|------|
| [01-why-ax.md](./01-why-ax.md) | 왜 AX인가 — 리프레임(3축)·라이프사이클 |
| [02-roi-guard.md](./02-roi-guard.md) | ROI·오버엔지니어링 가드 (정직) |
| [03-architecture.md](./03-architecture.md) | 매니페스트(SoT)·파이프라인·자동화 루프·서버 경계 |
| [04-planning-ax.md](./04-planning-ax.md) | 기획자 AX (본인업무 + 개발팀 해소 병목) |
| [05-design-ax.md](./05-design-ax.md) | 디자이너 AX (동상) |
| [06-governance.md](./06-governance.md) | 거버넌스·보안·측정·블라인드스팟 |
| [07-buy-vs-build.md](./07-buy-vs-build.md) | Manifest(manyfast.io) Buy vs Build · 자체구현 |
| [08-current-state.md](./08-current-state.md) | 현재 구현 현황 (as-is, md) |
| **[design-token-scan.md](./design-token-scan.md)** | **디자인 토큰 스캐너 심층** — 왜·사용·구현·확장·이식 |
| **[next-steps.md](./next-steps.md)** | **남은 작업** — 무엇을·언제(트리거)·무엇에 의존해서 |
| [09-glossary.md](./09-glossary.md) | 용어집 |
| README.md (이 문서) | 패키지 허브 + 명령 빠른참조 |

> 설계 SSOT(영속 정본)는 `.claude/knowledge/`(automation-loop·design-token-sync·design-qa). 이 폴더는 **그것을 사람이 읽기 쉽게 종합·보고용으로 정리**한 것.

---

## ★ 이 프로젝트에서의 실제 가치 순위 (정직)

모든 자동화가 동등하지 않다 — **이 프로젝트(잘 정돈된 단일 앱쌍 · 소규모 팀)** 기준 실제 효용:

1. **높음 (가동·실가치)**: `openapi-sync`(서버 드리프트 실적발) · CI `review:ai`(AI MR리뷰) · Claude 하네스(일상 개발)
2. **중간 (유지보수·v2 실가치, 진행 중)**: 기획갭 도구 — as-built·매니페스트·spec-check (별 세션)
3. **낮음 (이 레포 0 high — 재사용용)**: `design-token-scan` — 여기선 잡을 게 없고, 신규·덜 정돈된 레포에서 값이 난다

> **팀 규모 현실**: 거버넌스(provenance·RACI·KPI 대시보드, [06](./06-governance.md))는 **사용량/팀이 커질 때** 도입할 항목이지 지금 1순위가 아니다. 지금은 **린(lean)** — 실가치 스포크(openapi-sync·as-built)에 집중, 나머지는 트리거가 당길 때.

> **기원 · 우선순위 (실제 경위)**: AX는 **개발팀부터**가 우선. 시작은 *Figma를 긁어 기획문서 기반 디자인시안 생성*(생성형 end — 판단 비중 최대·자동화 천장 가장 낮음, [01](./01-why-ax.md))이었고, 그 탐색에서 **결정적 win인 `openapi-sync`가 crystallize**됐다. 즉 "야심찬 생성"에서 출발해 **결정적 스포크가 실가치로 떨어진** 건강한 패턴 — 그래서 *생성형 디자인*이 아니라 *dev-AX(openapi-sync·하네스)*부터가 맞는 순서다.

---

## 1. 왜 AX인가 (요약)

개발(코드)은 **결정적**이라 OpenAPI 계약만 있으면 거의 자동화된다. 반면 **기획·디자인은 판단 작업**이라 "버튼 누르면 생성"이 안 나오는 게 정상 — AX는 **① 구조화 ② 비평 ③ 역문서화** 3축으로 들어가고, 그 산출물이 곧 개발 파이프라인의 입력이 된다. 진실(SoT)은 **결정적 매니페스트/계약**에 두고, AI는 그 위의 **얇은 층**(게이트 초안·비평·질의)으로만 쓴다 → 정확 + 토큰 절약.

전체 논리·다이어그램은 [index.html](./index.html).

---

## 2. 지금 구현된 것 (오늘 기준)

| 자동화 | 무엇 | 명령 / 위치 | 상태 |
|--------|------|-------------|------|
| **openapi-sync** | 서버 OpenAPI ↔ `@repo/api` 계약 동기화. 필드 드리프트 = 컴파일 에러로 차단 | `pnpm openapi` · `scripts/verify-api-openapi.mjs` · `.claude/skills/openapi-sync` | 가동 (실드리프트 적발: eventCode·deadline DTO) |
| **design-token 스캐너** | arbitrary className + inline 하드코딩 값 + NativeWind 위반 검출(비차단) | `pnpm design-token-scan` · `scripts/design-token-scan.*` | 가동 (Tier-1+2+NativeWind, 26 테스트) — [심층](./design-token-scan.md) |
| **CI `review:ai`** | 모든 MR Claude Code 자동 코드리뷰 | `.gitlab-ci.yml` review 스테이지 | 프로덕션 가동 |
| **Claude Code 하네스** | 에이전트·스킬·지식·훅 (일상 개발 AX) | `.claude/` | 가동 |
| **매니페스트/unit-audit** | 화면별 기획↔코드 정합·구현여부 결정적 판정 | `registry/` · `.claude/skills/unit-audit/{impl-scan,spec-check}.mjs` | 진행 중(별 세션) |

> as-is 상세·미착수 항목은 [current-state.html](./current-state.html).

### 명령 빠른참조 (fe/ 루트에서)
```bash
pnpm openapi             # OpenAPI 계약 동기화 + 대조 리포트
pnpm design-token-scan   # 디자인 토큰 이탈 검출 → scripts/output/design-token-scan.{md,json}
pnpm check               # lint + type-check + test (전체 검증)
```

---

## 3. 핵심 패턴 — 자동화 루프 (스포크)

모든 자동화가 **같은 모양**을 따른다 (정본: `.claude/knowledge/automation-loop.md`):

```
SoT 변경 → [소스 리더] → [결정적 검출기] → [경계형 자동수정] → [검증] → 사람 게이트
           (스포크별)     (= tsc/스캐너)     (exact·되돌림)      (lint/tsc/재스캔)  (판단)
```

| 스포크 | SoT | 검출기 | 도구 |
|--------|-----|--------|------|
| 1. API 계약 | 서버 OpenAPI | tsc (필드오류=타입에러) | `openapi-sync` ← **원형** |
| 2. 디자인 토큰 | 토큰/코드 | 스캐너 (regex) | `design-token-scan` |
| 3. 기획/QA | 구조화 스펙 | spec↔코드 grep | `unit-audit` (진행 중) |

**일반화되는 것 = 이 패턴 + `.claude` 하네스/스킬**이지, 특정 스크립트가 아니다. 새 레포엔 패턴+코어를 이식한다.

---

## 4. ROI · 오버엔지니어링 가드 (정직)

- 이 레포는 이미 규약을 잘 지킨다 — design-token 스캐너 베이스라인 **HIGH 위반 0**. 즉 **단독 한계효용은 낮다**.
- 가치는 **① 플랫폼 전반 재사용**(신규·덜 정돈된 레포일수록 큼) + **② 실드리프트를 잡는 스포크**(openapi-sync)에 있다.
- **선**: 스캐너 v1·openapi-sync·매니페스트 = 적정. **자동수정·정밀 AST·Figma write-back·대시보드를 이 깨끗한 레포에서 더 파는 건 오버엔지니어링** → 프로젝트 #2의 실제 마찰이 다음 깊이를 정의할 때.
- 규칙: **최소 재사용 코어 → 2nd 플랫폼 검증 → 채택률·KPI로 가치 확인.**

---

## 5. 다음 단계

1. **여기서 자동화 심화는 멈춤** (위 가드).
2. 프로젝트 #2가 실재하면 → 코어 **이식**(scan 경로·토큰 출처 파라미터화) → #2의 실제 위반이 자동수정·대시보드 요구사항을 정의.
3. 기획 AX(spec yaml 초안 생성기 등)는 매니페스트/unit-audit(별 세션)가 안정된 뒤.

상세 빌드 플랜·의존성은 [roadmap.html](./roadmap.html).
