# design-token-sync — 디자인 토큰 거버넌스 루프 (설계 정본)

> **목표**: Figma(디자이너 저작) → 추출 → `@repo/design-token` 반영 → FE 소비처 **인라인·오류값 검출 → 자동 수정**. `openapi-sync` 의 디자인 토큰판.
> **위치**: [automation-loop.md](./automation-loop.md) 스포크 #2.

---

## 1. 왜 token-diff(equality) 가 아니라 sync 인가

- `scripts/design-token-diff.mjs`(Figma↔token equality)는 **비차단 체크포인트**로 유지하되, 차단 게이트·확장의 정답은 아니다. 이유: 비교 대상이 원래 *한 사람*(FE)이면 어긋날 구조가 없고, 진짜 drift 는 **소비처 인라인값**(`#11C5A7` 은 valid TS → tsc 침묵).
- `openapi-sync` 가 잘 쓰이는 이유: 서버 spec ↔ FE 코드 = **진짜 남남** → 실제 drift.
- **해법**: Figma 를 colors·typo 의 **진짜 출처**로 두고 leaf write-back + **스캐너**(루프의 `tsc` 역할)로 소비처를 잡는다.

| | 비교 대상 | 독립 | 잡을 게 |
|---|---|---|---|
| openapi-sync | 서버 spec ↔ FE 코드 | ✅ | 필드 drift |
| token-diff | Figma snapshot ↔ code token | 부분 | colors·typo leaf (비차단) |
| **design-token-sync** | Figma → token → 소비처 | 단일 흐름 | 인라인·오류값 |

---

## 2. `openapi-sync` ↔ `design-token-sync` 단계 매핑

| openapi-sync | → design-token-sync |
|---|---|
| 1. `v3/api-docs` fetch | 1. Figma Variables fetch (**MCP `get_variable_defs`**) |
| 2. `generated/openapi.ts` 재생성 | 2. Figma 값을 `tokens/*.ts` leaf 에 **write-back** (MAPPING 경유) |
| 3. **tsc** 가 영향 소비처 식별 | 3. **스캐너**가 인라인·잘못된 값 식별 (tsc 침묵 구간) |
| 4. `@repo/api` 모듈 타입 수정 | 4. (2에서 처리) |
| 5. 소비처 수정 | 5. 인라인 → 토큰 참조 자동 수정 |
| 6. `pnpm type-check` | 6. `build:common` + type-check + 재스캔 clean |
| 7. 갭 보고(삭제 금지) | 7. UNMAPPED Figma var / 토큰 없는 인라인 → 보고 |

> **3행 = 스캐너가 1순위인 이유.** 인라인 hex 는 타입 에러가 아니므로 결정적 스캐너가 필수.

---

## 3. leaf write-back (완전 생성 아님)

`colors.ts`/`typography.ts` 는 flat Figma Variables 로 표현 불가능한 **구조·파생**을 갖는다:

- `mutedForeground: grayScale[2]` — semantic → primitive 참조
- `PRIMARY_GRADIENT_STOPS` → `gradients.primary` + `gradientColors.primary` 파생
- `gradients.primary: linear-gradient(...)` — 계산 템플릿
- `typography.* : { fontWeight: fontWeight.semibold }` — enum 참조

⇒ Figma = **leaf 값**(hex/px) 출처, **구조**는 TS 손작성. sync 는 MAPPING leaf 만 갱신. `scripts/design-token-diff.mjs` 의 **MAPPING** 테이블이 write-back 명세 겸 diff SSOT.

**장기**: 토큰 churn↑ / 멀티브랜드 / 다크모드 스케일 시 **Tokens Studio → DTCG → Style Dictionary** 생성으로 승급(write-back·MAPPING 폐기).

---

## 4. 스캐너 설계 (검출 엔진)

### 4.1 검출 — 2티어

- **Tier 1**: className arbitrary `{prefix}-[...]` — `rounded-[`·`text-[`·`bg-[#`·`border-[#`·spacing px. 문자열 스캔, 양앱.
- **Tier 2**: inline / `StyleSheet.create` — web `style={{…}}`, RN color/backgroundColor/borderRadius/fontSize 리터럴. AST.

### 4.2 "옳은 토큰" 판정 — 역인덱스

- `design-token-diff.mjs` 의 TS 트랜스파일 로더 재사용 → value→token 역맵 + property→Tailwind prefix 맵.

### 4.3 자동 수정 안전선

- **exact value match + 알려진 property→category 만** 자동 수정. near-match·모호 → 보고만.

### 4.4 false-positive 관리

- 중앙 allowlist + `// design-token-ignore`. OpenAPI verifier 의 intentional-fields 패턴 계승.

### 4.5 출력

- JSON + MD: `{ rule, severity, file, line, property, found, suggested, fixable }`. 시작은 비차단.

### 4.6 기존 도구 정리

- `validate-nativewind` 훅 → 스캐너 lib 흡수.
- `design-token-guardian` → 판단 역할만(gray 의미·의도성·모호).

---

## 5. Figma → token (write-back 경로)

- **읽기**: MCP `get_variable_defs`. Variables REST API 는 Enterprise 전용 → nightly cron 은 플랜 의존.
- **좌표**: `registry/figma-files.json`(`design`) · 스냅샷 `registry/design-token-figma.json` · MAPPING `scripts/design-token-diff.mjs`.
- **write-back**: MAPPING leaf 만 갱신. UNMAPPED → 보고, 추측 금지.

---

## 6. dead token & impact (후속)

- 역인덱스 구축 시 usage 인덱스 동시 구축 → dead(소비처 0)·impact(토큰→파일) 파생.

---

## 7. 정본 / 연계

- 토큰 SoT·소유권: [design-tokens.md](./design-tokens.md)
- token diff·Code Connect·VR: [design-qa.md](./design-qa.md)
- 모델 원형: `.claude/skills/openapi-sync`, `scripts/verify-api-openapi.mjs`
- 패키지: `packages/design-token/src/tokens/`
- 도구: `design-token-guardian`, `validate-nativewind`
