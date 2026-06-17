# @repo/api

> Moggoji 프론트엔드 모노레포 공용 API 패키지 — HTTP 클라이언트, 타입, 에러 코드, URL 빌더

webAdmin(관리자 웹)과 appUser(참가자 앱) 양쪽이 공유하는 서버 API 레이어입니다.

---

## 빠른 시작

### 1. 초기화 (앱 진입점에서 1회)

```typescript
import { setupApi } from '@repo/api'

setupApi({
  clientType: 'web',        // 'web' | 'app'
  baseURL: 'https://api.example.com',
  version: 'v1',            // 기본값 'v1'
  getAccessToken: () => localStorage.getItem('accessToken'),
  getRefreshToken: () => localStorage.getItem('refreshToken'),
  setTokens: (at, rt) => { localStorage.setItem('accessToken', at); localStorage.setItem('refreshToken', rt) },
  clearTokens: () => { localStorage.removeItem('accessToken'); localStorage.removeItem('refreshToken') },
  onAuthError: () => { window.location.href = '/login' },
})
```

> ⚠️ 위 `localStorage` 키(`accessToken`·`refreshToken`)는 **개요용 예시**다. 실제 키는 앱별로 다르다 — webAdmin 은 AT `auth-access-token` + RT Zustand persist `auth-storage`(상세: `webAdmin/CLAUDE.md` §인증·토큰).

### 2. 모듈에서 API 함수 import

```typescript
import { getEventList, type EventListDto } from '@repo/api/event'
import { login, heartbeat } from '@repo/api/auth'
import { getUserContext } from '@repo/api/auth'
```

### 3. 에러 처리

```typescript
import { parseApiError, getApiErrorMessage, BIZ_ERROR_CODES } from '@repo/api'

try {
  await someApiCall()
} catch (error) {
  const { code, message } = parseApiError(error) // 기본값 '' — FE 폴백 없음(서버 message 그대로)
  if (code === BIZ_ERROR_CODES.DEVICE_CONFLICT) {
    // 디바이스 충돌 처리
  }
  // API 에러 문구는 서버 담당 — 빈 message 는 표시하지 않는다(서버 책임).
  // 네트워크/404·5xx 등 서버가 줄 수 없는 케이스 문구는 HTTP 클라이언트가 채운다.
  if (message) toast.error(message)
}
```

---

## 디렉터리 구조

```
packages/api/src/
├── index.ts              # 루트 re-export (setupApi, 상수, 에러 유틸, 설정)
├── setup.ts              # setupApi() — 전역 설정 싱글턴
├── config.ts             # ClientType, ApiVersion, buildApiUrl(raw), createApiConfig
├── constants.ts          # API_RESPONSE_CODES, AUTH_ERROR_CODES, BIZ_ERROR_CODES 등
├── error-utils.ts        # parseApiError, getApiErrorMessage, requireData
├── http/
│   ├── client.ts         # getHttpClient() — Axios 인스턴스 + 인터셉터 (토큰 주입, refresh)
│   ├── api-client.ts     # buildApiUrl, buildSysApiUrl + apiPost, apiPostSys, apiPostBlob, apiPostFormData
│   ├── path-matcher.ts   # 라우트 세그먼트 매칭 (`path-matcher.test.ts`)
│   ├── excel-file.ts     # postExcelBlob, uploadExcelMultipart — 패키지 **내부**만 import; `package.json` exports 비노출. 앱은 `apiPostBlob` / `apiPostFormData` 사용
│   └── refresh.ts        # 토큰 리프레시 (isRefreshing + failedQueue, 선택 wrapTokenRefreshExecution)
├── generated/
│   └── openapi.ts        # OpenAPI 생성 타입 (pnpm openapi 산출물 — 커밋됨. 직접 수정 금지, 앱에서 직접 import 금지)
├── types/
│   ├── index.ts          # 타입 re-export
│   ├── api.ts            # ServerResponse<T>, ApiError 등
│   ├── common.ts         # Address, Coordinates, Location, BaseSearchDto<K> (searchList 베이스)
│   ├── excel-upload.ts   # OpenAPI UploadPayloadResponse, UploadFailRow (엑셀 멀티파트 공통)
│   └── openapi-guard.ts  # KeysMatchServer·ExpectTrue — 응답/DTO 키 정합 가드 (§OpenAPI codegen)
└── modules/              # 도메인별 API 함수 30개 (정본: package.json exports `./<name>` 키, `.`·`./types` 제외)
    ├── auth.ts
    ├── mobile-auth.ts
    ├── signup.ts
    ├── terms.ts
    ├── device.ts
    ├── account.ts
    ├── mypage.ts
    ├── member.ts
    ├── orgnz.ts
    ├── invite.ts
    ├── notification.ts
    ├── event.ts
    ├── event-participant.ts
    ├── event-participant-self.ts
    ├── event-transport.ts
    ├── event-room.ts
    ├── event-option-schedule.ts
    ├── schedule.ts
    ├── common-code.ts
    ├── hr-code.ts
    ├── client-manage.ts
    ├── user-manage.ts
    ├── common-file.ts
    ├── user-file.ts
    ├── pii-mask-unlock.ts
    ├── code-mapping.ts
    ├── code.ts
    ├── subscription.ts
    ├── sys-log.ts            # /sys/v1/log/* — 페이지뷰 등 시스템 로그 적재 (apiPostSys)
    └── today.ts              # appUser 전용 — TODAY 홈 (`getToday`)
```

## 모듈 목록 (30)

`package.json` `exports` `./<name>` 키 (알파벳):

`account` · `auth` · `client-manage` · `code` · `code-mapping` · `common-code` · `common-file` · `device` · `event` · `event-option-schedule` · `event-participant` · `event-participant-self` · `event-room` · `event-transport` · `hr-code` · `invite` · `member` · `mobile-auth` · `mypage` · `notification` · `orgnz` · `pii-mask-unlock` · `schedule` · `signup` · `subscription` · `sys-log` · `terms` · `today` · `user-file` · `user-manage`

루트 `.` · `./types` 포함 **export 키 32개**.

---

## API 함수 헬퍼 (4종)

**OpenAPI 자동 대조**: 모노레포 루트에서 `pnpm openapi` — 본 패키지 `modules/` 호출 경로와 Gateway 공개 스펙(`v3/api-docs`) 교집합·필드 차이는 `scripts/output/api-openapi-verify.md` 및 **`api-openapi-verify.json`** (`tsFieldAnalysis`·`matchedDetails`) 참고 (`fe/` 기준 상대 경로).

모든 모듈 함수는 아래 헬퍼로 작성합니다. `getHttpClient().post` 직접 사용은 금지입니다.

| 헬퍼 | 내부 URL 빌더 | 반환 타입 | 용도 |
|------|--------------|-----------|------|
| **`apiPost<T>(ep, body?, opts?)`** | `buildApiUrl` → `/{clientType}/v1/...` | `Promise<T>` | 대부분의 비즈니스 API (조회/등록/수정/삭제) |
| **`apiPostSys<T>(ep, body?, version?)`** | `buildSysApiUrl` → `/sys/v1/...` | `Promise<T>` | 플랫폼 독립 시스템 API (공통코드 등) |
| **`apiPostBlob(ep, body?, opts?)`** | `buildApiUrl` | `Promise<Blob>` | 엑셀/파일 다운로드 (Blob 응답) |
| **`apiPostFormData<T>(ep, file, body?, opts?)`** | `buildApiUrl` | `Promise<T>` | 엑셀/파일 업로드 (multipart FormData) |

`opts?: { version?: ApiVersion }` — API 버전 오버라이드용 선택적 파라미터. `apiPostSys`의 세 번째 파라미터는 `version?: ApiVersion` 직접 전달.

**BaseVO `searchList`**: Gateway `SearchDto.searchKey` 는 OpenAPI상 `string`만 정의된다. 도메인별 허용 토큰은 `@repo/api` 모듈에서 유니온·빌더로 고정한다(예: `event.SearchDto`, `event-participant` 참가자 검색 항목). **예외**: `getRepresentativeDelegationCandidateList`는 `searchList` 미지원 — `clientNo`만 필수. 규칙·예외는 `fe/.claude/knowledge/api.md` 「SearchDto.searchKey」절.

### 사용 패턴

```typescript
import { apiPost } from '../http/api-client'

// 데이터 반환 (T 명시)
export const getEventList = (request: EventSearchRequest): Promise<EventListResponse> =>
  apiPost('/event/getEventList', request)

// void 반환 (T 생략 — 기본 void)
export const updateEvent = (request: UpdateEventRequest): Promise<void> =>
  apiPost('/event/updateEvent', request)
```

```typescript
import { apiPostBlob, apiPostFormData } from '../http/api-client'

// 엑셀 다운로드
export const downloadExcelEventList = (request: DownloadRequest): Promise<Blob> =>
  apiPostBlob('/event/participant/file/downloadExcelEventParticipantList', request)

// 엑셀 업로드
export const uploadExcelInvite = (file: File, request: { eventCode: string }): Promise<UploadResponse> =>
  apiPostFormData('/event/participant/file/uploadExcelEventParticipantInvite', file, request)
```

### 버전 override

기본값은 `setupApi()`에서 설정한 version (`v1`). v2 엔드포인트만 명시:

```typescript
export const getNewFeature = (request: Req): Promise<Res> =>
  apiPost('/feature/get', request, { version: 'v2' })
```

---

## URL 빌더

| 빌더 | 생성 URL | 사용 기준 |
|------|---------|----------|
| `buildApiUrl(ep)` | `/{clientType}/{version}/...` | 서버 명세가 `/web/v1/...` 또는 `/app/v1/...` |
| `buildSysApiUrl(ep)` | `/sys/{version}/...` | 서버 명세가 `/sys/v1/...` |

URL 빌더는 `http/api-client.ts`에 있으며, `setupApi()`의 전역 설정(`clientType`, `version`)을 자동으로 읽습니다. 모듈 함수에서 직접 사용할 필요 없이 `apiPost` 등 헬퍼가 내부적으로 호출합니다.

---

## 모듈 해석 방식

| 앱 | 해석 방법 | 설정 |
|----|----------|------|
| webAdmin (Vite) | `package.json` exports field | 자동 |
| appUser (Metro) | `tsconfig.json` paths 와일드카드 (`@repo/api/*` → `modules/*`) | 자동 |

새 모듈 추가 시 `package.json` exports에 1줄만 추가하면 양쪽 모두 import 가능합니다. appUser tsconfig 수정은 불필요합니다.

---

## 새 모듈 추가 절차

1. `src/modules/<name>.ts` 파일 생성 (kebab-case, 단수 명사)
2. `package.json` exports에 `"./<name>"` 엔트리 추가
3. BIZ_ERROR_CODES 있으면 `src/constants.ts`에 등록
4. 검증: `pnpm -F webAdmin type-check && pnpm -F appUser type-check`

> 상세 절차: `fe/CLAUDE.md` §`@repo/api` 모듈 추가 절차 참고

**TypeScript 엄격도**: `tsconfig.json`에 `noUnusedLocals: true` · `noUnusedParameters: true` 설정됨. 미사용 import·변수·파라미터는 컴파일 에러(TS6133). 의도적으로 사용하지 않는 변수는 `_` 접두사로 표시 (`_res` 등). 타입 단언 전용 alias는 `export type _X = ...` 패턴으로 "사용됨" 처리.

---

## OpenAPI codegen (타입 "검사 → 생성")

### 의도 (왜)

모듈의 요청/응답 타입을 손으로 쓰면 서버 계약 변경 시 **아무도 안 고치고 런타임에 터진다**
(실증 사고: `event-participant-self` 가 `eventNo` 전송 ↔ 서버는 `eventCode` 요구 — 사고 후에야 발견).
codegen 은 서버 OpenAPI 스펙에서 타입을 **생성**해 모듈 타입이 거기서 **파생**되게 만든다 —
서버가 필드를 리네임/제거하면 재생성 직후 **컴파일 에러**로 드러난다. 런타임 코드는 생성하지 않는다
(orval/hey-api 기각 — 4종 헬퍼·인증 인프라가 이미 정교).

### 파이프라인 (서버 배포 후 갱신 절차)

```bash
pnpm openapi              # ① fresh fetch + 검사 리포트 + 타입 재생성 한 방
pnpm type-check           # ② 전체 재검증 — 모든 Pick·키 가드가 새 스펙으로 재컴파일
```

개발자 노출 명령은 `pnpm openapi` 하나 — fetch·검사·생성이 항상 함께 돈다(스펙 무변경이면 생성물 diff 0).

- `src/generated/openapi.ts` 는 **커밋한다** (CI·팀원이 Gateway 비의존). 재생성 diff 는 리뷰 대상.
- ③ 에서 에러가 나면 = 서버 계약 변경이 FE 에 영향 — 해당 모듈 타입/소비처를 같이 수정한다.

### 모듈 타입 작성 패턴 (2종)

**① 요청 타입 — `Pick` + 보강.** 서버 스키마에서 의미 필드만 골라 파생:

```typescript
import type { components } from '../generated/openapi'

export type FooRequest = Pick<
  components['schemas']['FooRequestV1'],
  'eventCode' | 'statusList' | 'pageNum'        // 키가 서버에 없으면 즉시 컴파일 에러
> & {
  status?: StatusCode                            // 스칼라 리터럴: Pick 포함 + 재선언 (string & union = union)
  statusList?: StatusCode[]                      // 배열 리터럴: Pick 제외 + 수동 (string[] & union[] 은 안 좁혀짐)
  searchList?: FooSearchDto[]                    // 중첩 FE DTO·searchList: Pick 제외 + 수동
}
```

base/pagination 상속 노이즈(`regAt`·`searchList`·`pageNum` 등)는 FE 가 원래 쓰던 것만 Pick 한다.

**② 응답/DTO 타입 — 모양 불변 + 키 가드.** 서버 응답 스키마는 전 필드 optional 이라
Pick 하면 소비처가 파손되고, FE 런타임 실측(`| null` 마스킹·리터럴 codeId)을 intersection 으론 표현 못 한다.
FE interface 는 그대로 두고 **키 존재만** 검증한다 (`src/types/openapi-guard.ts`):

```typescript
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// 파일 하단 — 서버가 필드 리네임 시 재생성 후 TS2344 (위반 키가 에러 메시지에 노출)
export type FooOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<FooListItem, components['schemas']['FooListDtoV1']>>,
]
```

**서버 스펙 갭** (FE 가 실사용하는데 스키마에 없는 필드 — 예: `OrgnzListDtoV1.sortOrder`):
필드를 지우지 말고 ① 해당 필드에 "서버 스펙 갭" 주석 ② 가드는 `Omit<FE, '필드'>` 로 예외
③ 백엔드에 보완 요청 → 반영되면 Pick/가드로 이관. 갭은 위처럼 모듈 코드에 인라인 표기(주석+`Omit`) — 별도 갭 문서 없음.

### FE 소비처(webAdmin·appUser) 주입 방식

**소비처는 아무것도 바뀌지 않는다.** codegen 은 `@repo/api` **내부** 구현이고, 앱은 기존처럼 모듈 타입을 import 한다:

```typescript
// webAdmin·appUser — 기존과 동일. generated 를 직접 import 하지 않는다.
import { getEventParticipantList, type EventParticipantSearchRequestV1 } from '@repo/api/event-participant'
```

- 앱에서 `@repo/api/src/generated/...` 직접 import **금지** — 서버 raw 스키마(전 필드 optional·loose string)가
  앱으로 새면 FE 리터럴·null 계약이 사라진다. 경계는 항상 모듈 타입.
- 서버 필드명 변경의 전파 경로: 재생성 → 모듈 Pick 키 에러 → 모듈 수정 → 소비처가 그 타입을 쓰므로
  앱 쪽 영향도 같은 tsc 에서 연쇄로 드러남.

### 적용 현황·미적용 사유

요청 Pick·응답 키가드 양쪽 적용: `auth` · `mobile-auth` · `account` · `signup` · `terms` · `mypage` · `invite` · `orgnz` · `member` · `event` · `event-participant` · `event-transport` · `event-room` · `event-option-schedule` · `schedule` · `hr-code` · `client-manage` · `user-manage` · `notification` · `pii-mask-unlock` (20개).

미적용 모듈 및 사유:

| 모듈 | 사유 |
|------|------|
| `sys-log` | `/sys` 게이트웨이 — BIZ OpenAPI 밖 |
| `user-file` | 인덱스 시그니처 허용 타입 |
| `common-code` | grouped Record 유틸 — Pick/가드 미해당 |
| `device` | 타입 미경유 함수 |
| `today` | appUser 전용 — 응답 노멀라이저 중첩 구조. 요청 Pick 적용됨 |
| `event-participant-self` | void 전용 엔드포인트 — 응답 DTO 없음. 요청 Pick 적용됨 |
| `subscription` | 수동 타입(서버 스키마 OpenAPI 미포함) |
| `code` · `code-mapping` | 수동 inline 타입 (인라인 객체 요청·관리 기능) |
| `common-file` | Blob 전용 — 응답 DTO 없음 |

갭은 모듈 코드에 인라인 표기(`"서버 스펙 갭"` 주석 + 가드 `Omit` 예외) — 별도 갭 문서 없음.

---

## 토큰 리프레시

- **엔드포인트**: `POST /session/refresh` (`buildApiUrl`이 `/{clientType}/{version}/` prefix를 자동 붙임)
- **방식**: `isRefreshing` + `failedQueue` 큐 패턴 — **같은 탭**에서 동시 401 발생 시 1회만 refresh, 나머지는 큐 대기
- **다 탭 직렬화(선택)**: `setupApi({ wrapTokenRefreshExecution })` — `getRefreshToken`~`setTokens`·`/session/refresh` 호출 블록을 앱이 넘긴 래퍼로 감싼다. webAdmin은 **Web Locks + in-flight 단일화**로 RT 회전 서버와의 탭 간 경쟁을 완화한다 (`fe/webAdmin/src/app/api/setup.ts` 참고). appUser 등은 미설정 시 기존과 동일.
- **진행 중 요청 취소·늦은 응답 폐기(선택)**: `getRequestAbortSignal` — axios `config.signal`에 합성; 로그아웃 시 `abort()`. `getAuthEpoch` — 요청 시 스냅샷, 응답 시 불일치면 **`SESSION_SUPERSEDED`** reject; raw refresh POST에도 동일 signal·epoch 검사. 취소는 **`REQUEST_ABORTED`**(`ERR_CANCELED`).
- **공개 API** (`DEFAULT_PUBLIC_PATHS`): `mobileAuth/`, `signup/`, `account/getFindId`, `account/updateResetPassword`, `login`, `invite/getInviteInfo`, `invite/updateAcceptInviteNoAuth`, `invite/updateRejectInviteNoAuth`, `invite/insertSignup` — JWT 에러 시 refresh 없이 에러 반환. 앱별 추가 경로(비JWT·인터셉터 우회)는 각 앱 `setup.ts`에서 `DEFAULT_PUBLIC_PATHS`에 spread: webAdmin은 `session/refresh`, `commonCode/getCommonCodeGroupedList`, `log/insertPageView`(페이지뷰·비로그인 허용) 등 — **정본은 각 앱 `setup.ts`의 `publicPaths`**

---

## 에러 처리 유틸

| 함수 | 용도 |
|------|------|
| `parseApiError(error, defaultMsg?)` | `{ code, message }` 추출 |
| `getApiErrorMessage(error, defaultMsg?)` | message 문자열만 추출 |
| `requireData<T>(response, endpoint?)` | `ServerResponse.data` 안전 추출 (null이면 throw) |

모듈 함수에서는 `apiPost`가 내부적으로 처리하므로 `requireData`를 직접 사용하지 않습니다.

---

## 에러 코드 상수

정본: `src/constants.ts`. 아래는 README 동기화용 요약(코드 추가·변경 시 constants와 함께 갱신).

| 상수 | 범위 | 비고 |
|------|------|------|
| `API_RESPONSE_CODES` | 공통 | `SUCCESS: 1` |
| `AUTH_ERROR_CODES` | `11xxx` · `92001` | `JWT_ERROR: { MIN: 11001, MAX: 11999 }`, `UNAUTHORIZED: 92001` |
| `REQUEST_ERROR_CODES` | `91xxx` | `INVALID_REQUEST: 91001`, `INVALID_PARAMETER: 91002`, `VALIDATION_FAILED: 91003`, `REQUIRED_FIELD_MISSING: 91004` |
| `AUTHZ_ERROR_CODES` | `92xxx` | `ACCESS_DENIED: 92002` |

### `BIZ_ERROR_CODES` (분기 처리용)

| 구분 | 키 | 코드 |
|------|-----|------|
| Gateway | `TOO_MANY_REQUESTS` | 13005 |
| 로그인·세션 | `LOGIN_FAILED` | 31001 |
| | `NO_CLIENT_ASSIGNED` | 31005 |
| | `SAME_CLIENT_SWITCH` | 31006 |
| | `USER_AUTH_REVOCATION_FAILED` | 31022 |
| Refresh Token | `REFRESH_TOKEN_EXPIRED` | 31014 |
| | `REFRESH_TOKEN_INVALID` | 31015 |
| | `REFRESH_TOKEN_REUSE_DETECTED` | 31016 |
| | `DEVICE_CONFLICT` | 31017 |
| | `DEVICE_MISMATCH` | 31018 |
| | `REFRESH_TOKEN_INACTIVE` | 31019 |
| SMS·계정 찾기 | `SMS_AUTH_NAME_EMPTY` | 31401 |
| | `ACCOUNT_NOT_FOUND` | 31402 |
| | `ACCOUNT_NOT_FOUND_BY_NAME` | 31403 |
| | `ACCOUNT_NOT_FOUND_BY_EMAIL` | 31404 |
| | `SMS_AUTH_EMAIL_EMPTY` | 31405 |
| | `PHONE_NUMBER_EMPTY` | 31201 |
| | `TERMS_VERSION_MISMATCH` | 31703 |
| 권한 위임 | `USER_DELEGATE_TARGET_NOT_ADMIN` | 32014 |
| | `USER_DELEGATE_SELF_NOT_ALLOWED` | 32015 |
| | `USER_NOT_OWNER` | 32016 |
| | `USER_NOT_IN_CLIENT` | 32017 |
| 회원가입 | `EMAIL_DUPLICATED` | 31104 |
| | `BUSINESS_DUPLICATED` | 31106 |
| 초대 | `INVITE_NOT_FOUND` | 31801 |
| | `INVITE_EXPIRED` | 31802 |
| | `INVITE_EMAIL_NOT_MATCH` | 31803 |
| | `INVITE_ALREADY_REGISTERED` | 31804 |
| | `INVITE_ALREADY_CLIENT_MEMBER` | 31805 |
| | `INVITE_ALREADY_PROCESSED` | 31806 |
| | `INVITE_VERIFICATION_FAILED` | 31808 |
| 공통코드 | `CODE_NOT_FOUND` | 33003 |
| 회사 | `CLIENT_NOT_FOUND` | 34001 |
| | `CLIENT_ACCESS_DENIED` | 34002 |
| | `CLIENT_MODIFY_DENIED` | 34003 |
| | `SERVICE_STATUS_SAME` | 34004 |
| | `SERVICE_STATUS_HAS_ACTIVE_EVENT` | 34005 |
| | `SERVICE_STATUS_WAITING_REGRESSION_FORBIDDEN` | 34006 |
| | `SERVICE_STATUS_INVALID` | 34007 |
| PII·사용자 | `USER_ROLE_NOT_ALLOWED` | 36002 |
| | `USER_REINVITE_NOT_ALLOWED` | 36009 |
| | `USER_INVITE_CANCEL_NOT_ALLOWED` | 36010 |
| | `PII_MASK_UNLOCK_RATE_LIMITED` | 38002 |
| | `PII_MASK_UNLOCK_NOT_GRANTED` | 38003 |
| 행사 | `EVENT_NOT_FOUND` | 37001 |
| | `EVENT_REGISTRATION_DEADLINE_PASSED` | 37019 |
| 참가자 | `PARTICIPANT_ALREADY_REGISTERED` | 37105 |
| | `INVITE_ALREADY_PENDING` | 37106 |
| | `USER_NOT_FOUND_IN_CLIENT` | 37107 |
| | `OPERATOR_INVITE_NOT_ALLOWED` | 37110 |
| | `INVALID_PARTICIPANT` | 37113 |
| | `OPERATOR_STATE_TRANSITION_NOT_ALLOWED` | 37114 |
| | `ATTENDANCE_TRANSITION_LOCKED` | 37115 |
| | `UNIFORM_EXISTING_SELECTION_LOCKED` | 37116 |
| | `NICKNAME_DUPLICATED` | 37117 |
| Step 참가 응답(단체복·옵션일정) | `EVENT_PARTICIPATION_INVALID_STATUS` | 37150 |
| | `UNIFORM_DEADLINE_EXPIRED` | 37151 |
| | `UNIFORM_OPTION_NOT_FOUND` | 37152 |
| | `OPTION_SCHEDULE_NOT_FOUND` | 37153 |
| | `OPTION_SCHEDULE_DEADLINE_EXPIRED` | 37154 |
| | `OPTION_SCHEDULE_NOT_TARGET` | 37155 |
| | `OPTION_SCHEDULE_FULL` | 37156 |
| | `OPTION_SCHEDULE_CANCELLED` | 37157 |
| | `OPTION_SCHEDULE_TARGET_EXCEL_VALIDATION_FAILED` | 37185 |
| 객실 | `EVENT_ROOM_STAY_NOT_FOUND` | 37301 |
| | `EVENT_ROOM_NOT_FOUND` | 37302 |
| 교통수단 | `EVENT_TRANSPORT_NOT_FOUND` | 37401 |
| | `EVENT_TRANSPORT_CAPACITY_EXCEEDED` | 37402 |
| | `EVENT_TRANSPORT_ALREADY_ASSIGNED` | 37403 |
| | `EVENT_TRANSPORT_REASSIGN_CONFIRM_REQUIRED` | 37404 |
| | `EVENT_TRANSPORT_TYPE_CHANGE_NOT_ALLOWED` | 37405 |
| | `EVENT_TRANSPORT_DEADLINE_AFTER_DEPARTURE` | 37406 |
| | `EVENT_TRANSPORT_PARTICIPANT_NOT_ELIGIBLE` | 37407 |
| 구성원 | `USER_EMAIL_DUPLICATED` | 50002 |
| | `MOBILE_NO_INVALID` | 50003 |
| | `USER_NOT_FOUND` | 50011 |
| | `USER_LEAVE_NOT_REQUESTED` | 50021 |
| 조직 | `ORGNZ_NOT_FOUND` | 60001 |
| | `ORGNZ_NAME_DUPLICATED` | 60004 |
| | `ORGNZ_HAS_MEMBERS` | 60010 |

---

## 설정 아키텍처

```
setupApi({ clientType, baseURL, version, ... })
    ↓ (전역 싱글턴 저장)
getApiConfig()
    ↓ (api-client에서 읽기)
apiPost('/endpoint') → buildApiUrl('/endpoint') → '/{clientType}/{version}/endpoint'
                     → getHttpClient().post(url, body)
                     → response.data.data as T
```

소비 앱에서는 `apiPost` 등 헬퍼를 사용하므로 `buildApiUrl`을 직접 호출할 필요가 없습니다.

---

## 참고

- 모듈 추가 절차: `fe/CLAUDE.md` §`@repo/api` 모듈 추가 절차
- 확정 스펙: `fe/.claude/knowledge/api.md`
- 서버 API 명세: `api-docs/` (별도 레포)
