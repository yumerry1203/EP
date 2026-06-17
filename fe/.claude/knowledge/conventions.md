# 공통 컨벤션 (web + app 플랫폼 무관 SSOT)

> webAdmin·appUser **양쪽에 동일하게 적용되는 플랫폼 무관 컨벤션의 단일 정의처.**
> 한 곳 정의 → 양쪽 `CLAUDE.md` 링크 → 양쪽 reviewer 집행.
> **이미 `fe/CLAUDE.md`에 있는 공통 규칙은 여기 중복하지 않는다**: 배럴 금지·re-barrel 금지, API 4종 헬퍼, `@repo/common-code` 경유, `*At`/`*Date` 필드명, 한국어 용어 통일.
> 플랫폼 강제 차이(NativeWind vs Radix·라우터·인증 인프라)는 묶지 않는다 — 각 앱 `CLAUDE.md`.

## 적용 시점 표기

- **[신규부터]** — 새로 짜는 코드에만 적용.
- **[즉시]** — 기존 코드에도 적용 (위반 발견 시 수정 가능, 동작 무영향).

## 네이밍

| 규칙 | 내용 | 시점 | 강제 |
|------|------|------|------|
| **조회 훅 = `useGet*`** | TanStack Query **순수 조회 훅**(서버 함수 1:1 래퍼)은 `useGet<서버함수명>` (예: `useGetEventDetail`·`useGetNotificationList`). **가공·다중쿼리·컴포지션 훅**(`useEventExtras`·`useEventSchedule`·`use*Page`)은 bare 유지가 옳음 — 1:1 아님 | 즉시 | reviewer |
| **유틸 파일 = `*.utils.ts`** | dot+utils 접미사 단일 스타일 (예: `scheduleListSelection.utils.ts`·`course.utils.ts`). camel+`Utils`(`fooUtils.ts`)·kebab(`foo-utils.ts`) 금지. 단일 술어 함수 파일은 함수명 camelCase 허용(`isOptionDeadlinePassed.ts` — web `filterRoomsForManualAssignment` 선례) | 즉시 | reviewer |
| **뮤테이션 CRUD = `useInsert*`/`useUpdate*`/`useDelete*`** | 서버 endpoint 동사와 정렬. 도메인 고유 액션(`useAcceptParticipation` 등)은 허용 | 신규부터 | reviewer |
| **매퍼 = `*Mapper.ts` + `*Mapper.test.ts`** | 단수 camel (예: `scheduleMapper.ts`·`eventMapper.ts`). dot 테스트명(`event.mapper.test.ts` 형) 금지 | 즉시 | reviewer |
| **도메인 폴더 = 단수 + full word** | `event`(`events` ❌)·`notification`(`noti` ❌) — src 레이어 한정, `app/` 라우트 세그먼트(URL·딥링크)는 별개 | 즉시 | reviewer |

## 구조·테스트

| 규칙 | 내용 | 시점 | 강제 |
|------|------|------|------|
| **테스트 co-location** | `*.test.ts`는 소스 파일 옆. **`__tests__/` 디렉터리 금지** | 즉시 | reviewer |
| **entities = read-only** | entities 는 조회 훅·타입·읽기 UI·순수 유틸까지. mutation 은 features. (app entities 의 매퍼·VM 변환은 §서버 필드 직소비의 허용 3종 안에서만 정당 — 경계는 "읽기"인지) | 즉시 | reviewer |
| **queryKey 다중 무효화 = `invalidate*Queries` 헬퍼** | 같은 도메인 여러 queryKey 를 수동 나열하지 않고 도메인 `queryKeys.ts`의 `invalidate*` 함수로 묶는다 (web `useInvalidateSchedule` 패턴). 다중 무효화가 생기는 도메인부터 | 신규부터 | reviewer |
| **공유 승격 = 진짜 cross 만** | "여러 곳이 쓴다"가 아니라 **형제 기능 간 직접 import 가 필요할 때만** 공유 등급으로 승격 — 조립 컴포넌트(assembly)가 쓰는 모달·훅은 해당 기능 폴더 소유(가짜 cross 승격 금지). web 은 도메인 root(계약)·`_shared/<cluster>/`(구현물) 2등급 + root 파일(테스트 제외) > 12 분해 트리거 — `webAdmin/docs/ARCHITECTURE.md` §2.B 룰 5·6 정본 | 즉시 | reviewer + ESLint(web) |

## 서버 필드 직소비 (passthrough 키 리네임 금지) — FE 리드 확정 (2026-06)

소비처는 `@repo/api` 응답 필드를 **그대로(키 리네임 없이)** 쓴다. 같은 값을 다른 키로 옮겨담는 표시 VM·매퍼는 만들지 않는다.

| 규칙 | 내용 | 시점 | 강제 |
|------|------|------|------|
| **그리드 = 서버 목록 DTO 직접 소비** | `DataGridColumn<서버DTO>` + `dataItemKey`=서버 PK. 표시 포맷은 **표시 레이어에서만** — 공통코드 라벨은 `readFormat`, 날짜·전화·합성 문자열은 `cells.data` 셀 렌더러(+순수 헬퍼) (web `MemberListColumns`·`getMemberListColumns` 선례) | 즉시 | reviewer |
| **RHF 폼 필드명 = 서버 필드명** | 응답 표시 필드는 응답 필드명(`orgnzName`), 요청 전송 필드는 요청 필드명(`orgnzNo`·`userRole`·`officePosition`·`eventRole`·`eventNickname`). 임의 축약(`officePstn`)·용어충돌 명(`department`·`auth`) 금지 | 즉시 | reviewer |
| **1:1 passthrough 키 = 서버명** | 매퍼가 정당(아래 허용 3종)하더라도 값 그대로 옮기는 키는 서버 필드명 유지 (app `NotiItem.title/content/notificationType` 선례) | 즉시 | reviewer |

**허용 (위반 아님) 3종**:
1. **제네릭 UI 컴포넌트 props 계약** — `RadioItem`/`SelectBox`의 `{ value, label }`, 트리의 `TreeDataItem { id, name }` 등 공유 컴포넌트 API 로의 매핑.
2. **다중 소스 정규화 도메인 모델** — 여러 DTO·분기(일반 일정·옵션세트·자식)를 한 UI 모델로 합치는 구조 변환 (web/app `Schedule`, app `Event`). 키가 특정 서버 필드와 1:1 이 아님. 원본 보존(`_rawItem`) 권장.
3. **파생·계산 필드** — 불린화(`isRead`←`readYn`)·합성 키(`id` 문자열화 — 리스트 key 계약)·합성 표시 문자열(D-day·`description`)·폼 hydrate 파싱(Date 객체). **파생임이 이름에 드러나야** 하고, 1:1 passthrough 를 파생으로 위장하지 않는다.

## 폼 (Zod + RHF)

| 규칙 | 내용 | 시점 | 강제 |
|------|------|------|------|
| **mode = `onTouched` + `reValidateMode: 'onChange'`** | 신규 폼 기본값 (RHF 표준 UX — 첫 blur 전 에러 미노출 + touch 후 실시간. RN 도 Controller `field.onBlur` 로 동일 동작. FE 리드 확정). **예외**: 단계형 스텝폼·즉각 피드백 필드(인증코드·전화번호 자릿수 등)는 `onChange` 허용 — RN UX 상 자연스러움. app 기존 `onChange` 10개 폼은 잔존 허용 | 신규부터 | reviewer |
| **password 특수문자 SSOT** | `[@$!%*#?&]` 8종·8~20자 — web `shared/lib/validation/primitives.ts` ↔ app `features/auth/validation.ts` 동일 유지. 한쪽만 변경 금지 | 즉시 | reviewer + test |

## mutation 에러 모델 (양쪽 **전역 `MutationCache.onError`**)

훅별 `onError` 표시 반복·누락(조용한 실패)을 막기 위한 양쪽 공통 모델 (TanStack 표준형):

| | webAdmin | appUser |
|---|---|---|
| 비즈 에러 표시 | 전역 `MutationCache.onError` → **Alert** (`shared/config/query-client.ts`) | 전역 `MutationCache.onError` → **haptic.error + toast** (`shared/api/queryClient.ts`) |
| opt-out | `meta: { silent: true }` + 자체 처리 | 동일 (`meta.silent`) |
| 에러 문구 | **서버 message 그대로 · FE 폴백 없음** — API 에러 문구는 서버 담당(비즈 에러는 서버가 사용자용 message 항상 제공, 실측). 빈 message 면 Alert 미표시(`if(!message) return`) | 동일 — FE 폴백 없음. `getApiErrorMessage(error, '')`/`parseApiError(error, '')` 로 서버 message 만, 빈 message 는 `if(message)` 가드. app `errorFallback` 폐기(2026-06-13) |
| 시스템 에러(5xx/네트워크) | 전역 → `SystemErrorPage` | 전역 → `SystemErrorPage` (`meta.retryOnNetworkError` 멱등 opt-in 시 재시도 오버레이) |
| 훅 안에서 | catch 에서 `alert.error(...)` **금지** | `onError` + toast 직접 작성 **금지** (특수 비즈 분기만 `meta.silent` + `onError`) |
| meta 타입 | `Register`(`queryMeta`·`mutationMeta`)로 전역 선언 — 오타 컴파일 차단 (`query-client.ts`, silent) | 동일 — `Register.mutationMeta` (`queryClient.ts`, silent·retryOnNetworkError) |

- 양쪽 모두: **단순 mutation 은 에러 코드를 한 줄도 안 쓴다** — 전역이 처리. 전역 동작 가드 테스트: app `shared/api/queryClient.test.ts`.
- **무폴백 레이어 (2026-06-13, web·app 동일)**: API 응답 에러 = **서버 message 그대로**. `@repo/api` HTTP 클라이언트(`http/client.ts`)가 비즈 에러(서버가 code 줌)의 빈 message 를 `''` 로 두고, 소비처(전역 onError·핸들러 catch)는 `if(message)` 로 빈 표시를 가드한다. `parseApiError`/`getApiErrorMessage` **기본값 = `''`**(FE 폴백 없음). **서버가 줄 수 없는 케이스**(네트워크·404/5xx·요청취소)의 문구만 `client.ts` 가 FE 문구로 채운다(`'네트워크 오류…'`·`'서버 오류…'`). 비즈 code 별 FE 문구도 서버 message 로 통일(DEVICE_CONFLICT 31017·마스킹 권한 36002/횟수 38002·약관버전 31703 — 분기 **동작**(캐시무효화·clearAuth)은 유지, **문구**는 서버). **FE 문구 유지 예외 = 서버 message 미보장 케이스만**: 게이트웨이 rate-limit(13005·useGetMe)·정상응답 분기(SMS `verified:false`, 에러 아님).

## TanStack Query `staleTime` — **전역 0 + `refetchOnMount: 'always'` 양쪽 통일** (데이터 정합성 우선)

다중 관리자(web)·실시간 행사 운영(app) 특성상 항상 fresh 가 기본. 캐시는 **훅별 staleTime 명시로 opt-in** 한다:

| | webAdmin | appUser |
|---|---|---|
| 전역 기본 | **0 + `refetchOnMount: 'always'`** + gcTime 10분 (`shared/config/query-client.ts`) | **0 + `refetchOnMount: 'always'`** (`shared/api/queryClient.ts`) |
| 캐시 opt-in (훅별 명시·사유 주석 필수) | eventRoom·eventList 60초(모달 재마운트 최적화)·알림 목록 Infinity(SSE invalidate 기반) 등 | eventDetail 5분·participantDetail 2분 등 |

> 신규 조회 훅은 staleTime 미지정(=전역 0)이 기본. 캐시가 필요할 때만 훅에 명시 + 사유 주석. 수치를 바꿀 땐 이 표를 같이 갱신.
>
> ⚠️ **전역 `refetchOnMount:'always'`는 훅별 staleTime 을 마운트 시점에 무력화**한다 — web 의 캐시 opt-in 훅은 `refetchOnMount: true`(stale 일 때만)를 함께 명시해 의도를 보존(`useTransportScheduleList` 선례). **mutation 후 정합성은 staleTime 과 무관** — `invalidateQueries` 배선이 담당(등록 직후 목록 즉시 갱신 보장, 예: `useInsertEvent`→`EVENT_LIST_QUERY_KEY`).

## 사용자 문구 카탈로그 (`shared/messages/ko.ts`) — web 전 도메인·app 파일럿 (2026-06)

- **키 체계 = `도메인.행위`** (예: `MSG.profile.updated`·`MSG.phone.smsSent`) — 도메인 중첩 객체 + `as const`. 동적 조립 문구는 함수형 엔트리.
- **범위 = FE 자체 발생 문구만** (성공 toast·FE 가드/검증·빈 상태). **API 에러 문구는 서버 담당이라 카탈로그 비대상**(FE 폴백 없음). 로그·주석·테스트 단언·**폼 검증(zod) 메시지는 제외**(스키마 co-location 유지).
- **공유 패키지로 올리지 않음** — web(경어체 Alert)·app(짧은 toast) 톤 상이. 키 체계만 양쪽 컨벤션 공유.
- 적용 상태: **web 전 도메인 이전 완료**(event·company·auth·masking·account·client·mypage·mobileAuth — `alert.success/error/info/warning`·`alert.confirm` title/description·`runWithAlert`/`useMobileAuthFlow` 전달 문구 전수) · app `myinfo` 파일럿 — **신규 코드는 사용자 노출 한국어 리터럴 직접 작성 대신 `MSG` 등재** (reviewer 집행).
  - web 카탈로그: `webAdmin/src/shared/messages/ko.ts`. **반복 버튼 라벨(예/아니요/확인/취소/삭제/닫기)·폼 미저장 종료 확인은 `MSG.common.*`** 으로 통합, 도메인별 메시지 본문·title·description·toast·가드는 `MSG.<domain>.*`. 동일 도메인 내 중복 문구는 한 키로 통합, 도메인 무관 반복 본문은 2번째 소비처에서 `common` 승격(선제 생성 금지). **서버 message 패스through(`alert.error(message)`)는 카탈로그 비대상**(FE 폴백 없음).

## 유틸 시그니처 (신규 코드 작성 시)

- **`truncate(text, maxLength, suffix = '...')`** — suffix 3번째 옵셔널 인자 형태 기준 (web 형). app 단축형(`(str, maxLen)`)에 새 기능 추가 시 web 시그니처로.
- Provider 순서 원칙(공통): **ErrorBoundary > QueryClientProvider > 인증 init > 도메인 Provider** — 플랫폼 전용 Provider(Gesture·Keyboard 등)는 각자.

## import 순서 — ESLint 가 SSOT (수동 정렬 금지)

- 양쪽 모두 **`eslint-plugin-simple-import-sort`** `error` 레벨로 강제 (web `eslint.config.js` · app `eslint.config.js`). PostToolUse hook 의 `eslint --fix` 가 자동 정렬 — **손으로 재정렬하지 않는다** (hook 이 즉시 되돌림).
- 그룹 규칙(양쪽 동일): **그룹 1** 외부 모듈 + `@` alias(`@repo/*`·`@assets/*` 등) 통합 알파벳순 → 빈 줄 → **그룹 2** 내부 `@/*` 알파벳순. 상세 예시는 app [CONVENTION §4](../../appUser/docs/CONVENTION.md) (공통 채택 — web 도 동일 규칙).

## PR 셀프 체크 (공통 — 플랫폼 항목은 각 docs)

- [ ] `pnpm lint` + `pnpm type-check` 통과 (해당 워크스페이스)
- [ ] `any`·`as any` 신규 추가 없음 (`@ts-ignore`·`eslint-disable` 신규 금지 — fe/CLAUDE.md)
- [ ] 신규 코드가 본 문서 네이밍(`useGet*`·`*.utils.ts`·CRUD 동사·매퍼) 준수
- [ ] 서버 응답 소비 키가 서버 필드명 그대로인지 — 표시 VM·passthrough 리네임 신규 추가 없음 (위 §서버 필드 직소비, 허용 3종 예외)
- [ ] mutation 에러가 **전역 위임**인지 — 훅에 onError+표시 직접 작성 없음, 에러 문구는 서버 message 그대로(FE 폴백 없음), meta(silent/retryOnNetworkError)로 지정 (위 §mutation 표)
- [ ] 테스트 co-location (`__tests__/` 금지) · 변경 관련 테스트 통과
- [ ] 관련 docs·CLAUDE 갱신 (구조·컴포넌트 API 변경 시)
- 플랫폼 전용 항목: app → [CONVENTION §14](../../appUser/docs/CONVENTION.md)·[COMPONENT-GUIDE §6](../../appUser/docs/COMPONENT-GUIDE.md) (NativeWind·접근성·displayName 등) / web → [webAdmin/CLAUDE.md](../../webAdmin/CLAUDE.md) 검증 절

## 커밋·작업 스코프 태깅 (신규부터)

> 태그는 **좁힐 때만**. 무태그 = 공유/양쪽 (Conventional Commits scope-optional 표준).

| 표면 | app/web 한정 | 공유/양쪽 (기본) |
|------|-------------|------------------|
| 커밋 | `feat(web):` · `fix(app):` | `feat:` (scope 생략) |
| PR·작업·todo | `[web]` · `[app]` | 무접두 |
| 스킬·커맨드 이름 | `web-` · `app-` 접두 | 무접두 (`api-review`) |

- 공유 packages 한정 커밋은 패키지명 scope: `(api)`·`(common-code)`·`(design-token)`·`(icons)` — pnpm `--filter` 워크스페이스 경계와 동일.
- ❌ **concern 스코프(`ui`·`design`·`auth` 등) 금지** — 조합 폭발. 도메인 구분은 커밋 본문·feature 폴더가 담당.
- ❌ **에이전트 리네임 금지** (`webAdmin-reviewer` 등 — `mr-review.sh`·`/review`·`subagent_type` 참조 다수).

## 집행 배선 (이 문서를 읽는 곳)

- `webAdmin/CLAUDE.md`·`appUser/CLAUDE.md` 탐색 인덱스 → 이 파일
- `webAdmin-reviewer`·`appUser-reviewer` — "공통 컨벤션" 체크 카테고리가 이 파일 기준으로 집행
- ESLint 승격 가능 항목(파일명 패턴 등)은 위반 0 확인 후 별도 검토
