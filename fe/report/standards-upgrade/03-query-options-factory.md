# 03 — `queryOptions()` 팩토리 표준 (**보류** — 트리거 충족 시 착수)

> **보류**: 효익이 이 레포에서 한계적(전역 `staleTime 0 + refetchOnMount 'always'` 로 prefetch 효익 구조적 부재, 키↔fn 이중정의는 기존 web `Keys` factory 가 이미 해소). web 57훅 "신규부터" 전환은 신구 혼재를 즉시 시작하나 효익은 미래에 분산 — 비대칭이라 트리거 시점에 착수.

## 트리거 (하나라도 충족 시 착수)

1. **prefetch·라우트 loader 패턴 실수요 발생** (TanStack Router loader 도입, staleTime 전역 정책 변경 등 — 효익 ①이 살아나는 순간)
2. `getQueryData` 타입 불일치 **실제 버그** 발생
3. TanStack 이 키 상수 패턴을 공식 deprecated
4. 위임/후임 개발자의 표준화 요청 (핸드오프 후 온보딩 마찰 실증)

## 착수 시 설계 (사이드이펙트 분석 반영)

원안(v5 공식 `queryOptions()` — useQuery·invalidate·테스트가 같은 객체 재사용, `getQueryData` dataTag 추론)에 가드레일 4개를 더해 적용:

1. **FSD 합성 방향**: queryOptions(entities)는 **로컬 키 상수/빌더** 사용. features `Keys` factory 가 `.queryKey` 를 import 해 합성 — entities→features 역행 import 금지 (Keys factory 12개가 전부 features 에 있음).
2. **키 리터럴 재잠복 금지**: `FRESH_KEYS`·invalidate 헬퍼는 반드시 factory/`.queryKey` 참조 — queryOptions 안에 숨은 리터럴을 바깥에서 재정의하지 않는다.
3. **스프레드 금지**: `{...someQueryOptions, select}` 는 dataTag 타입 체인을 깨뜨림 — select 는 정의부 포함 또는 `useQuery(opts, select 인자형)` 사용. app 기존 스프레드 2건도 착수 시 보정.
4. **옵션 위치 단일화**: staleTime 등 쿼리 옵션은 queryOptions 정의부에만 (캐시 opt-in 시 `refetchOnMount: true` 동반 규칙 동일 적용).

적용 정책: 신규부터 의무 + 기존은 손댈 때만 (빅뱅 금지). 같은 파일 인라인 허용(1소비처 단순 조회에 파일 분리 강제 금지). 선례 전환 1건 = web `useGetEventDetail`(소비처 3곳).

## 수용 기준 (착수 시)

- [ ] conventions.md 규칙 행 + 양쪽 reviewer 체크 1줄 + 위 가드레일 4개 등재
- [ ] 선례 1건 전환 후 tsc·jest 통과
- [ ] FRESH_KEYS 류 prefix 소비처가 `.queryKey` 참조로 동작 확인
