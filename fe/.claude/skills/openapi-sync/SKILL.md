---
name: openapi-sync
description: |
  Use when the server API contract changed (서버 배포·스키마 변경) and @repo/api types +
  FE consumers must be synchronized. Triggers: "서버 계약 바뀜", "서버 배포됐어",
  "openapi 동기화", "pnpm openapi 돌려줘", "/openapi-sync", "스키마 바뀐 거 반영".

  Pipeline: fresh spec fetch → 타입 재생성 → tsc 로 영향 좌표 식별 → 모듈 타입 수정
  (요청 Pick·응답 가드) → 소비처 수정 → 전체 검증. 갭은 삭제 금지·보고.
---

# OpenAPI Sync — 서버 계약 변경 → @repo/api → FE 소비처 동기화

> 정본 가이드: [`packages/api/README.md` §OpenAPI codegen](../../../packages/api/README.md)

## 언제 쓰나

- 서버(Gateway) 배포로 API 스키마가 변경됐을 때
- `pnpm openapi` 가 mismatch 를 보고할 때
- 백엔드가 "필드 리네임/추가/제거했다"고 알려왔을 때

**쓰지 마** — 신규 모듈 추가는 `fe/CLAUDE.md` §모듈 추가 절차. 문서 동기화는 `/docs-review`. 전면 정합성 **감사(읽기 전용)** 는 `/api-review` (이 스킬은 코드를 고치는 쪽).

## 파이프라인 (순서 고정)

### 1. 스펙 fresh fetch + 검사 + 타입 재생성

```bash
pnpm openapi                    # 항상 fresh fetch(캐시 미사용) + 검사 리포트 + generated/openapi.ts 재생성 한 방
```

- 스펙은 매 실행마다 네트워크에서 새로 받는다 — `.cache-openapi.json` 은 체인 핸드오프 전용(spec source 아님).
- `scripts/output/api-openapi-verify.json` 의 `diff`(matched/onlyFe/onlyOpenApi)·`tsFieldAnalysis` 확인.
- 네트워크 불가 환경이면 사용자에게 스펙 JSON 경로(`OPENAPI_SPEC=...`)를 요청 — 지정 시 그 파일이 검사·타입생성 양쪽에 쓰인다.

### 2. 변경 식별

```bash
git diff --stat packages/api/src/generated/openapi.ts # diff 0 이면 계약 무변경 — 종료 보고
git diff packages/api/src/generated/openapi.ts        # 변경 스키마·필드 목록 추출
```

### 3. 영향 좌표 식별 — tsc 가 전부 찾아준다

```bash
pnpm -F @repo/api type-check && pnpm -F webAdmin type-check && pnpm -F appUser type-check
```

| 에러 위치 | 의미 | 조치 |
|----------|------|------|
| 모듈 `Pick<..., 'x'>` TS2344 | 서버가 요청 필드 `x` 리네임/제거 | 모듈 Pick 키를 새 서버명으로 → 소비처 연쇄 에러 따라가며 수정 |
| 가드 `ExpectTrue<...>` TS2344 (`unknownKeysNotInServer`) | 서버가 응답 필드 리네임/제거 | FE 응답 타입 키 갱신 → 소비처 사용처 수정 |
| 앱 소비처 에러 | 위 수정의 연쇄 | 새 필드명 채택 (conventions §서버 필드 직소비 — passthrough 리네임 금지, 서버명 그대로) |
| 에러 0 + diff 있음 | 필드 **추가**만 (하위호환) | 모듈 타입에 반영할지 판단 — 소비처가 쓸 필드만 Pick 에 추가 |

### 4. 수정 패턴 (packages/api/README §OpenAPI codegen 과 동일)

- **요청**: `Pick<components['schemas'][...], 키>` + `& {}` 보강(스칼라 리터럴 재선언·배열 리터럴/중첩 DTO 수동)
- **응답/DTO**: FE 모양 유지 + 모듈 하단 `XxxOpenApiKeyGuards` 가드 갱신
- **서버 갭** (FE 실사용 필드가 새 스펙에서 사라짐): **임의 삭제 금지** — 런타임이 진짜 안 주는지 사용자/백엔드 확인. 의도적 제거 확정 시에만 FE 필드+소비처 제거. 불명확하면 모듈에 `"서버 스펙 갭"` 주석 + 가드 `Omit` 예외로 코드에 인라인 표기 후 보고 (별도 갭 문서 없음).
- 소비처 수정 시 **런타임 의미 변화 주의**: 리네임은 단순 치환이지만, 타입(string→number)·필수성 변화는 폼·그리드·검증 로직까지 영향 — 해당 화면 테스트 필수.

### 5. 검증 (전부 통과해야 완료)

```bash
pnpm lint && pnpm type-check && pnpm test       # 단위 전체
pnpm e2e -- e2e/api-endpoints.spec.ts e2e/api-field-consistency.spec.ts   # 계약 e2e (dev GW 필요)
```

- e2e 는 `webAdmin/.env`(`VITE_API_BASE_URL`) 필요 — 없으면 `.env.example` 복사.

### 6. 관련 문서 갱신 (필드·URL·에러코드가 실제로 바뀐 경우만)

계약이 바뀌었으면 정본 문서를 코드와 맞춘다 — 변경 없으면 생략.

- **`.claude/knowledge/api.md`** — 필드명·URL·에러코드 확정 스펙 (1차 정본)
- **`fe/CLAUDE.md` §필드명 규칙 / §한국어 용어 통일** — 명명 규칙에 영향 줄 때만
- 미해결·백엔드 확인 필요 항목 → `fe/report/` (남은 작업만, 이력·완료표기 금지)

이력·점수·전후수치는 docs/knowledge 에 남기지 않는다 — 사실만 갱신.

### 7. 보고 형식

- 변경 스키마·필드 (서버 diff 요약)
- 수정 파일 (모듈 / webAdmin 소비처 / appUser 소비처)
- 발견 갭 (백엔드 전달 필요 항목 — 모듈 `"서버 스펙 갭"` 주석·가드 `Omit` 예외로 인라인 표기)
- 검증 결과 (lint·tsc 3·jest·e2e exit code)

## 주의

- `generated/openapi.ts` 직접 수정 금지 (재생성 산출물 — 커밋은 한다)
- 앱(webAdmin·appUser)에서 `generated/` 직접 import 금지 — 경계는 모듈 타입
- 커밋은 `feat(api):`/`fix(api):` 스코프, 모듈 변경과 소비처 변경을 한 커밋으로 (계약 변경의 원자성)
