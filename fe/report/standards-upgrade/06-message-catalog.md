# 06 — 사용자 문구 카탈로그 중앙화 (**webAdmin 전 도메인 완료 · appUser 잔여**)

## 배경·정책

- **API 에러 문구는 서버 담당** — 비즈 에러는 서버가 사용자용 한국어 message 를 **항상 제공**(실측: 31000·37007·91002 등 전수 message 채워짐). FE 는 서버 message 를 **그대로** 쓰고 **폴백을 두지 않는다**. `meta.errorFallback`·핸들러 catch 폴백·전역 기본문구 전부 폐기.
- **카탈로그(MSG) = 프론트 자체 발생 문구만** — 성공 toast·FE 가드/검증·빈 상태. (서버 에러 폴백 아님)
- 중앙화 효익: ① 카피 수정 = ko.ts 1줄 diff ② 일관성 ③ i18n 진입로.

## 잔여 작업

> webAdmin 전 도메인 이관 완료(`webAdmin/src/shared/messages/ko.ts` — `MSG.common` 반복 버튼 라벨·`discardUnsavedConfirm` + 도메인별 네임스페이스). `alert.*`·`alert.confirm` title/description·`runWithAlert`/`useMobileAuthFlow` 전달 문구 전수 흡수. 서버 message 패스through는 비대상.

- [ ] **appUser 신규/터치 도메인 흡수** — `shared/messages/ko.ts` 기배포(8도메인: auth·org·phone·profile·event·eventInvite·termsReagree·signup). 신규 도메인 또는 터치된 도메인의 FE 자체 발생 문구는 MSG 로 흡수.
- [ ] **카피 통일 (기획 결정 필요)** — webAdmin 이관은 기존 문구를 **그대로 보존**(텍스트 미변경). 잔존 드리프트: 비번 성공 mypage "변경 완료되었습니다"(조사 누락, `MSG.password.changed`) vs account/find "변경이 완료되었습니다"(`MSG.account.passwordReset`) — 단일 키 통일은 **카피 변경**이라 기획 SSOT 확정 후. 마스킹 "열람"↔"숨기기" 용어축, 조직 탈퇴 "승인 후"↔"승인 완료 시" 등 동일.
- [ ] 폼 검증(zod) 메시지 — 카탈로그 범위 제외(스키마 co-location 유지, 재론 방지)

## 착수 시 설계 (합의된 방향)

1. 위치: 각 앱 `shared/messages/ko.ts` — 도메인별 중첩 객체 + `as const`:

```ts
export const MSG = {
  auth:   { loggedIn: '로그인되었습니다.', loggedOut: '로그아웃 되었습니다.' },
  event:  { participationAccepted: '행사 참석이 등록되었습니다.', optionScheduleSelected: '옵션일정 선택이 반영되었습니다.' },
  profile:{ updated: '프로필 정보가 수정되었습니다.' },
} as const
```

> MSG = **FE 자체 발생 문구만** (성공 toast·FE 가드). API 에러 폴백은 비대상(서버 message 그대로).

2. 소비: `useToastStore.getState().success(MSG.profile.updated)` — 동적 조립 문구(`${clientName} 초대를 수락…`)는 함수형 엔트리.
3. 범위: **FE 자체 발생 문구만** (성공 toast·FE 가드/검증·빈 상태). API 에러 문구는 서버 담당(폴백 없음). 로그·주석·테스트 단언은 제외.
4. 공통 패키지로 올리지 않음 — web(경어체 Alert)·app(짧은 toast) 톤이 달라 앱별 파일. 키 체계만 컨벤션으로 공유.
5. 강제: 신규 코드에서 사용자 노출 리터럴 직접 작성 시 reviewer 지적 (L1 lint 는 한국어 리터럴 전수 탐지가 과탐이라 보류).

## 수용 기준 (착수 시)

- [ ] webAdmin 도메인 1개 파일럿 이전 + 테스트 통과 (app 패턴 동일)
- [ ] conventions.md 에 키 네이밍 규칙(도메인.행위 — `profile.updateFailed`) 등재
- [ ] 카피 수정 시나리오 실측: 문구 1건 변경이 ko.ts 1줄 diff 로 끝남
