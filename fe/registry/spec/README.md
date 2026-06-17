# registry/spec — 구조화 기획 (L3, spec-conformance)

기획 화면 스펙을 **screenCode 별 YAML 1파일**로 구조화한다. `spec-check.mjs` 가 코드와 결정적 대조 → 기획 ↔ 코드 정확도를 AI 추측 없이 측정.

- **왜**: 기획 spec-conformance 정확도가 낮은 근본 원인 = 기획이 Figma 텍스트(stale·instance에 묻힘)라 AI 가 읽어 추측. 구조화하면 "스펙 항목 ↔ 코드 grep"이 결정적. (automation-loop 스포크 3 — 기획자 QA 자동화)
- **누가**: 기획자(핸드오프 시 FE). 화면당 1회 저작, 기획 변경 시 갱신.
- **스키마**: `screenCode · unit · code(grep 폴더) · fields[] · copy[] · rules[]{desc,grep}`. 예: [`WEB_MY_02_P.yaml`](./WEB_MY_02_P.yaml).
- **SoT 구분(중요)**: `copy`(문구·라벨·alert)는 **디자인 시안이 정본** — 디자인에 있는 정확 문구를 적는다(디자인↔코드 일치 검증). `rules`·플로우는 **기획이 정본**. 코드가 어느 쪽과 다르면 그게 드리프트.
- **copy 판정 = 카탈로그-aware**: `spec-check` 는 `copy` 문구를 `shared/messages/ko.ts` 에서 그 문구를 값으로 가진 **키**를 찾고, **화면 코드가 그 키를 실제로 참조하는지**까지 본다. "카탈로그 어딘가에 그 문구가 있음"(false-OK)을 "이 화면이 그 키로 그 문구를 씀"과 구분한다. 카탈로그에 없으면 인라인 문구로 폴더 직접 grep.
- **실행**: `node .claude/skills/unit-audit/spec-check.mjs [screenCode]` → 각 항목 OK(file:line)/MISS. MISS = 기획/디자인 요구가 코드에 없음(결정적).
- **카탈로그 위생** `spec-check.mjs --catalog` (디자인 fetch 0, 스펙 yaml 불요 — 전수): 디자인 SoT 문구가 `shared/messages/ko.ts` 에 모여 있으니 카탈로그 자체의 드리프트를 검출. ① **죽은 키**(정의됐으나 미참조=키 드리프트/삭제 후보) ② **교차도메인 정확중복**(`common` 승격 후보) ③ **근접중복**(교차도메인·편집거리≤2·길이≥14 = 같은 문구가 한 글자 다름 = 드리프트 후보, 사람 확인). 같은 도메인 변이(등록/수정·단수/복수)는 의도된 것이라 제외. 예: `password.changed`(조사 '이' 누락) ↔ `account.passwordReset` 를 d=1 로 잡음 — AI 검수가 놓친 카탈로그 드리프트.
- **범위**: 점진 도입 — 검수에서 자주 어긋나는 화면부터. 미작성 화면은 기존 `/unit-audit` 흐름(impl-scan + AI큐)으로 커버.
- 좌표(node-id·code)는 `registry/unit-registry.yaml` 이 SSOT — 여긴 스펙 내용(필드·문구·규칙)만.
