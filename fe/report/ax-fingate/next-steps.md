# AX 도입 — 남은 작업 (무엇을 더 해야 하나)

> 오늘 한 것 위에서 **앞으로 무엇을, 언제, 무엇에 의존해서** 할지. ROI 가드(README §4) 반영 — **"지금 다 만들기"가 아니라 트리거가 당길 때.**

**범례 — 트리거(언제 하나):** 🟢 지금 가능 · 🟡 프로젝트 #2 실재 시 · 🔵 병렬 세션(매니페스트/unit-audit) 안정 후 · 🟠 서버 배포 후 · ⚪ 보류(플랜/비용 게이트) · ♾ 상시

---

## 1. design-token 스캐너 (스포크 #2) 후속

| 작업 | 트리거 | 비고 |
|------|--------|------|
| 코어 **이식성** (scan 경로·토큰 출처·규칙 on/off 파라미터화) | 🟡 #2 | 지금 추측 파라미터화는 YAGNI — #2 구조가 정해질 때 |
| **자동수정 `--fix`** (exact value match + allowlist) | 🟡 #2 | 위반이 실제 쌓이는 레포에서 ROI 확인 후. 이 레포는 high 0이라 고칠 게 없음 |
| **정밀 AST** (typescript 컴파일러 API) | 🟡 #2 | 현재 regex(Tier-2-lite)가 놓치는 멀티라인·복잡 객체 |
| **Figma → token write-back** (MCP `get_variable_defs`) | 🔵/⚪ | 디자이너가 Figma 색/타이포 변경 → 토큰 동기화. design-token-diff MAPPING 재활용 |
| **dead/impact 패스** (미사용 토큰·"이 토큰 바꾸면 N파일") | 🟡 #2 | 역인덱스 구축 시 usage 인덱스 동시 |
| **validate-nativewind 훅 단일화** (스캐너 lib 호출) | 🟢/🟡 | 규칙은 흡수됨. 훅→lib 통합은 PostToolUse 리스크라 신중 |

---

## 2. 기획 AX (스포크 #3) — 병렬 세션 영역 위에 얹힘

> 매니페스트(`registry/unit-registry.yaml`)·`spec-check.mjs`·`impl-scan.mjs` 는 **별 세션이 구축 중**. 아래는 그 위에 얹는 남은 것.

| 작업 | 트리거 | 비고 |
|------|--------|------|
| **나머지 화면 spec yaml 작성** | 🔵 | spec-conformance 전수 동작 전제. 수기 부담 |
| **spec yaml 초안 생성기** (코드+Figma → yaml 초안 → 사람 검수) | 🔵 | 수기 병목 해소 = 진짜 AX. registry/spec 스키마 확정 후 |
| **spec ↔ OpenAPI/공통코드 enum 계약검증** | 🔵 | spec-check는 코드 grep만 — enum이 서버에 실재하는지는 미커버 |
| **진행률 롤업·대시보드** (도메인/전체 집계 + 비개발자 읽기뷰) | 🔵 | `impl-scan`은 surface별 판정 — 집계·시각화 별도 |
| **as-built 생성기** (코드→현행 동작 스펙 복원) | 🔵 | 유지보수·v2 핵심. spec yaml 초안 생성기와 같은 엔진 |
| **비-Git 입력창** (웹폼/Figma플러그인 → 매니페스트) | 🔵/🟡 | 비개발자가 Git 없이 기여 |

---

## 3. 외부 의존

| 작업 | 트리거 | 비고 |
|------|--------|------|
| **행사마감(deadline/close) FE 반영** | 🟠 서버 | `DeadlineConflictDtoV1`·`deadlineConflicts` 가 서버 OpenAPI 미반영 → 오늘 FE서 제거(서버 정합). 서버 배포 후 재추가 |
| **Code Connect** (Figma 컴포넌트↔코드) | ⚪ | Figma Dev Mode(유료, 최소 Org/Enterprise급) 게이트. 디자인 핸드오프 AX |
| **Figma Variables nightly cron** | ⚪ | Variables REST API = Enterprise 전용. MCP `get_variable_defs`로는 수동 트리거만 |

---

## 4. 크로스커팅 (상시)

| 작업 | 트리거 | 비고 |
|------|--------|------|
| **채택률·KPI 측정** | ♾ | 화면당 리드타임·재작업률·기능당 토큰비용·커버리지%. **없으면 "아무도 안 쓰는 자동화"로 죽음** |
| **패턴·스킬 자산화** (`.claude/skills` → 조직 표준) | ♾/🟡 | 일반화되는 건 스크립트가 아니라 패턴+하네스 |
| **데이터·보안 거버넌스** (Claude Enterprise 데이터 경계·PII·프롬프트 인젝션) | 🟡 | Enterprise 도입 전 필수. index.html §11 |
| **provenance·휴먼 사인오프** (AI 산출물 "초안/검증됨" 태그) | 🟡 | "AI가 자신있게 틀린 걸 초록체크" 방지. index.html §10 |

---

## 5. 권장 순서 (요약)

1. **지금**: 자동화 심화 멈춤 + CEO 보고(이 패키지) 마무리. ♾ KPI 기준선만 정의.
2. **프로젝트 #2 실재 시**: 코어 이식 → #2의 실제 위반이 자동수정·AST·대시보드 우선순위를 정의.
3. **병렬 세션 매니페스트/unit-audit 안정 후**: 기획 AX(spec 초안 생성기·계약검증·진행률 롤업·as-built).
4. **서버/플랜 게이트 풀리면**: deadline DTO·Code Connect.

> 핵심: **트리거가 당길 때 만든다.** 빈 케이스(이 레포 high 0)에 미리 만들면 #2에서 재작업.
