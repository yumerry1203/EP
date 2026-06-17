# 07 — 성능

> 남은 작업: web 번들 분할 + 정량 측정. (메모이제이션·리스트 가상화는 정착)

## 남은 작업

- **main 청크 라우트 lazy 분할** — main `index` 가 최대 단일 청크. 벤더 청크(`manualChunks`)는 이미 분리됨. TanStack Router 파일기반 라우트에 lazy 적용해 화면별 코드 분리.
- **lottie lazy-load/대체** — 애니메이션 단일 용도치곤 큰 청크. 사용처 확인 → 적으면 dynamic import 또는 경량 대체(Lottie-light/CSS).
- **대형 컴포넌트 리렌더 점검** — `data-grid` 1419 · `tree-multi-select` 970. React DevTools Profiler 로 핫 경로 확인 → 분해(01과 연계).
- **app(Metro) 번들 측정** — web만 측정함. `expo export` + source-map-explorer 1회.
- **전역 `refetchOnMount:'always'` 비용** — 핫 화면에서 체감 지연 시 해당 훅 캐시 opt-in(이미 패턴 존재).

## 비고

- design-token native preset 은 dist 참조 — 토큰 변경 시 빌드 누락이 런타임 미반영 원인(빌드 인지 필요).
