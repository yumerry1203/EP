# 03 — 테스트

> 남은 작업: 커버리지 임계 재설계 + app E2E 착수.

## 남은 작업

- **커버리지 디렉터리별 임계** — 글로벌 70% 임계 폐기. webAdmin UI 컴포넌트는 Playwright E2E 로 커버해 jest coverage 에 0%로 잡혀 글로벌 합산이 눌림(전략 분할 산물). `coverageThreshold` 를 로직 경로별로: `features/**/use*.ts` · `shared/lib/**` · `entities/**` · `*Schema.ts` · `*Mapper.ts` 高임계(80%+), UI 컴포넌트는 제외/저임계. 그 후 CI 게이트.
- **app E2E 착수** — `.maestro`/`.detoxrc` 부재. 도구 결정은 [ROADMAP §4](../ROADMAP.md)(agent-device 탐색 + Maestro 회귀, 계획 상세 [feature-audit.md](../feature-audit.md) §G). 앱 기능개발 종료 트리거 도달 시.

## 비고

- 테스트 co-location 100%(`__tests__/` 폴더 0). E2E 스펙 TS는 `pnpm type-check:admin:e2e` 별도 게이트.
- e2e 누적 행사 정리 유틸 `cleanup-e2e-events.spec.ts`(opt-in) 상시 보유.
