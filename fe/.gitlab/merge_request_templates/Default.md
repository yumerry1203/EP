## 대상

- [ ] webAdmin
- [ ] appUser
- [ ] 공통 패키지 (`@repo/api` · `@repo/design-token` · `@repo/common-code` · `@repo/icons`)


## 변경 유형

- [ ] 신규 기능
- [ ] 버그 수정
- [ ] 리팩토링
- [ ] 디자인/UI
- [ ] 설정·CI
- [ ] 문서

## 체크리스트

- [ ] `pnpm lint` 통과
- [ ] `pnpm type-check` 통과 (`@repo/api` 변경 시 양쪽 앱 모두)
- [ ] webAdmin `e2e/**/*.ts` 변경 시 `pnpm type-check:admin:e2e` 통과
- [ ] 관련 테스트 추가/통과

> 코드 품질 룰 (`eslint-disable` · `as any` · 시크릿 하드코딩 · FSD 위반 · 디자인 토큰 위반 등) 은 CI `review:ai` 봇이 자동 BLOCK 처리합니다.

## 관련 이슈

## 변경 사항

<!-- 무엇을, 왜 변경했는지 -->

Closes #
