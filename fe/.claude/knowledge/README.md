# `.claude/knowledge/` — 주제별 레퍼런스

> 현재 코드베이스 기준 팩트만 보관. 과거 변경 타임라인·날짜 접두 서술은 두지 않음(필요 시 git). 실제 코드와 불일치하면 즉시 수정.  
> 상위 인덱스(에이전트·스킬·훅): [`../README.md`](../README.md)

## 파일 목록

| 파일 | 범위 |
|------|------|
| [`api.md`](./api.md) | `@repo/api` — 헬퍼, 필드명, 에러 코드, URL (SSE·`/sys/v1/sse/connect`는 모듈 밖·`knowledge/webadmin.md` 교차) |
| [`conventions.md`](./conventions.md) | **web+app 공통 컨벤션 SSOT** — 조회훅 `useGet*`·유틸 `*.utils.ts`·폼 mode `onTouched`·mutation 에러 모델 교차·staleTime 정책 (양쪽 reviewer 집행, 신규 코드부터) |
| [`appuser.md`](./appuser.md) | appUser(moggoji) — Light FSD, NativeWind, UX 인프라, Expo Router·초대 딥링크 |
| [`auth.md`](./auth.md) | 인증·토큰 refresh·Step 시스템·device·heartbeat·Invite(`getInviteInfo`/앱 딥링크) |
| [`webadmin.md`](./webadmin.md) | webAdmin — Phase 4, FSD, 알림, **PII(권한 API→세션→active invalidate)**, 설계 결정 배경·도메인 플로우·금지 패턴·부록(ARCHITECTURE 이관분) |
| [`webadmin-tests.md`](./webadmin-tests.md) | webAdmin 테스트 파일 맵 — 파일별 검증 포인트 (MR 리뷰 회귀 범위 산정용) |
| [`design-tokens.md`](./design-tokens.md) | `@repo/design-token` 토큰·preset 전략 |
| [`design-token-sync.md`](./design-token-sync.md) | **design-token-sync 스포크 설계** — openapi 매핑·leaf write-back·스캐너 |
| [`automation-loop.md`](./automation-loop.md) | **거버넌스 우산** — SoT→스킬→검출→수정 루프·스포크 표 |
| [`design-qa.md`](./design-qa.md) | **디자인/시각 QA** — token diff·Code Connect·페이지 VR. `/unit-audit` P2·`design-token-diff` 참조 |
| [`expo.md`](./expo.md) | Expo SDK·EAS 빌드·OTA 정책 |
| [`monorepo.md`](./monorepo.md) | pnpm workspace·Metro·Vite·빌드 환경 · **`pnpm audit`·`overrides`·`patchedDependencies`** |

## 원칙

- **현재 상태만**: 문서 안에 변경 이력·날짜 타임라인을 쌓지 않음. 코드가 바뀌면 문서를 같은 커밋에서 갱신
- **한 줄 원칙**: 각 항목은 간결하게
- **CLAUDE.md와 분리**: 저장소의 `CLAUDE.md` = 강제 규칙. 여기 = 참조용 팩트(필요할 때만 Read)
- **`agent-memory-local/`** (gitignore): 에이전트 로컬 힌트만. 팀 knowledge·`CLAUDE.md`와 중복 금지
