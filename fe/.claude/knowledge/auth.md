# 인증·토큰·Step 시스템 레퍼런스

> 현재 코드베이스 기준. 다만 **세션·SSE·권한 회수의 계약**은 **`ef/server-docs/`** (`fe/` 기준 **`../server-docs/`**) 가 SSOT다 (아래 §서버 문서 SSOT).

## 서버 문서 SSOT (`fe/` 기준 `../server-docs/` · **ef**와 `fe` 동일 부모)

- **`docs-claude/policies/auth-process.md`** — `session/refresh`(§10.10 RT 1회용·재사용 시 처리)·`step/getSwitchClient` 회사 전환(§10.11)
- **`docs-api/event-catalog/sse-event-catalog.md`** — SSE wire 4종·`force-logout` thin-event·페이로드 `reason`/`message`
- **`docs-api/event-catalog/force-logout-reason-messages.md`** — `RevocationReason` 9종·한글 `message`·클라이언트 분기(예: `CLIENT_SWITCH`)
- 권한 회수 호출부→`RevocationReason`→MQ→SSE `force-logout` 흐름은 위 `force-logout-reason-messages.md` §1(9종 시나리오 매핑·클라이언트 동작 컬럼)에 통합되어 있다 (구 `docs-spec/plans/user-authorization-revocation-design.md` 는 server-docs 에서 제거됨)

서버에서 권한 회수가 일어나면 **best-effort** 로 `force-logout` SSE가 붙을 수 있다. FE는 **문서에 있는 `reason` 코드만** 분기·억제 대상으로 삼고, 문서에 없는 reason 은 forward-compat(문서 §4)로 처리한다.

## Step 시스템 (webAdmin + appUser 공통)

- `LoginStepResponseV1`: `{ stepNo: 2|3|4|5|99, stepData, accessToken?, tempToken? }`
- Step 2 = 회사 선택, Step 3/4/5 = moggoji 전용(참가응답·단체복·옵션일정), Step 99 = 완료
- Step 2 URL: `/step/getSelectClient`, getSwitchClient: `/step/getSwitchClient`
- appUser stepNo 매핑: 2→`/(auth)/select-org`, 3→`participation`, 4→`uniform`, 5→`schedule`, 99→`/(app)/today`
- `loginStepSnapshotStore`: Step 3~5 stepData 라우트 간 공유

## Token Refresh

- `POST /session/refresh` (NOT `/login/refresh`, NOT `/auth/refresh`)
- `TokenRefreshResponse`: `{ type:'LOGIN_COMPLETE', accessToken, refreshToken, expiresInSeconds, issuedAt, userNo?, userClientNo?, clientNo? }`
- 인터셉터: `isRefreshing` + `failedQueue` (**같은 탭** 큐, `api/src/http/refresh.ts`)
- **실패 시 RT 교체 감지(다탭)**: `setupApi` 선택 **`peekRefreshTokenForSupersedeCheck`** — refresh catch에서 **`getRefreshToken()` 재Await 금지**. 동기 스냅샷만 사용(webAdmin: `pickRefreshTokenForApi`+persist와 동일 규칙). 미설정(appUser)이면 조기 `SESSION_SUPERSEDED` RT 분기 생략·`clearTokens` 경로로 위임
- **다 탭 직렬화(선택)**: `setupApi({ wrapTokenRefreshExecution })` — refresh 본문(`getRefreshToken`→POST→`setTokens`)을 래퍼로 감쌈. **webAdmin**: `navigator.locks` (`webadmin-auth-refresh`) + `runRefreshOnce` (`fe/webAdmin/src/app/api/setup.ts`). **appUser**: 미설정(단일 앱 컨텍스트)
- **진행 중 요청 취소·늦은 응답 폐기(선택)**: `getRequestAbortSignal` + `getAuthEpoch`. **webAdmin**: `auth/requestScope` + **`mergeWithLogoutAbort`**(알림 SSE) + 스토어 **`authEpoch`**. `@repo/api` `client.ts`·`refresh.ts`가 signal·epoch 스냅샷 처리 → `REQUEST_ABORTED` / `SESSION_SUPERSEDED`
- 성공: `setTokens(newAT, newRT)` (앱 콜백)
- 실패: **`clearTokens`**(webAdmin: **`withPersistWriteSuppressed` 내부에서 `clearAuthStorageOnly` + `authEpoch++`**) + **`onAuthError`** → **`clearAuth`**(Abort·스토어·epoch 추가 증가). `checkAndMarkAuthErrorUi` + `localStorage` **`try/catch`**
- **`withPersistWriteSuppressed` 사용처 (webAdmin 5곳)**: 정본은 `webAdmin/CLAUDE.md` §인증 / 토큰 아키텍처 — `withPersistWriteSuppressed` 항목 참조
- 공개 API: **`packages/api/src/setup.ts`의 `DEFAULT_PUBLIC_PATHS`** — `mobileAuth/`, `signup/`, `account/getFindId`, `account/updateResetPassword`, `login`, `invite/getInviteInfo`, `invite/updateAcceptInviteNoAuth`, `invite/updateRejectInviteNoAuth`, `invite/insertSignup` (JWT 없이 호출 가능)
- **호스트 앱 확장** (`setupApi({ publicPaths })`):
  - **webAdmin** (`webAdmin/src/app/api/setup.ts`): `...DEFAULT_PUBLIC_PATHS` + `session/refresh` + `log/insertPageView`
  - **appUser** (`appUser/src/shared/api/setup.ts`): `...DEFAULT_PUBLIC_PATHS` + `session/refresh` 만 추가

## webAdmin 인증 구현 상세

- **Gateway clientType 고정**: webAdmin은 `clientType: 'web'`(`/web/v1/...`) 고정 — 상수 **`WEBADMIN_GATEWAY_CLIENT_TYPE`**(`webAdmin/src/app/config/authProductScope.ts` = `'web' as const`). `VITE_APP_PLATFORM` 등 환경변수와 무관. `setupApi`(`app/api/setup.ts`) clientType + `NotificationInit` SSE appPlatform 이 이 상수를 사용.

> **정본**: `webAdmin/CLAUDE.md` §인증 / 토큰 아키텍처 (강제 규칙·금지 패턴) + `webAdmin/docs/ARCHITECTURE.md` §8·§9 (플로우·캐시 격리 WHY)
>
> - AuthInit (F5·다탭·bounce-back 방지): `webAdmin/CLAUDE.md` §인증 / 토큰 아키텍처 → `onAccessTokenStorage setState 전면 금지` · `withPersistWriteSuppressed` 항목
> - 조직 전환 다탭 보호 (`useSwitchClient` → `withSwitchClientLock` → `applySwitchClientSuccess`): `webAdmin/CLAUDE.md` §인증 / 토큰 아키텍처 → `조직 전환 다탭 보호` 항목, `webAdmin/docs/ARCHITECTURE.md` §8 조직 전환 플로우
> - `meQueryKey(authEpoch)` 캐시 격리: `webAdmin/docs/ARCHITECTURE.md` §9 API 최적화 → `meQueryKey(authEpoch) 캐시 격리`
> - `removeQueries`·도메인 전역 `invalidateQueries` 금지 이유: `webAdmin/CLAUDE.md` §인증 / 토큰 아키텍처 + ARCHITECTURE §8 도메인 쿼리 캐시 격리 설계

## Device ID · Heartbeat (appUser)

- deviceId: iOS=IDFV, Android=androidId, Web=UUID v4. `src/core/deviceId.ts` (expo-application + expo-crypto)
- `useHeartbeat`: `AppState` 'active' 전환 시만 `heartbeat()` 호출. 인증 상태 한정, 실패 silent
- **요청 body 구조**: `LoginRequestV1`·`ClientSelectRequestV1`은 `deviceInfo: LoginDeviceInfoDto` **nested** 만 받음 (top-level `deviceId` 없음). **`ClientSwitchRequestV1`(getSwitchClient)은 예외 — top-level `deviceId` 와 `deviceInfo` 둘 다 받음** (라이브 OAS 2026-06-04 확인). switchClient 핸들러가 top-level `deviceId`를 읽으므로 nested만 보내면 **31020(기기 정보 확인 불가)** 발생 → `switchClient`는 top-level `deviceId` + `deviceInfo` 둘 다 전송 (`packages/api/src/modules/auth.ts`). `LoginCallOptions`는 `{ deviceId?, deviceInfo?: { deviceId?, platformCode?, fcmToken?, deviceModel?, appVersion? }, forceLogin? }`. appUser 소비처(`useLogin`·`useOrgChangePage`)는 `{ deviceInfo: { deviceId } }` 형태로 호출

## DEVICE_CONFLICT 처리

- `31017 DEVICE_CONFLICT`: `useLogin`/`useSelectClient`에서 Alert 강제로그아웃
- BIZ_ERROR_CODES 31014~31019: REFRESH_TOKEN_EXPIRED · INVALID · REUSE_DETECTED · DEVICE_CONFLICT · DEVICE_MISMATCH · INACTIVE

## Invite 플로우

- 공개 4개 + TEMP 2개: `getInviteInfo`·`updateAcceptInviteNoAuth`·`updateRejectInviteNoAuth`·`insertSignup`(비인증), `updateAcceptInvite`·`updateRejectInvite`(TEMP 토큰).
- `getInviteInfo` 요청: `{ clientNameEnglish, inviteEmail }` — 응답에 `inviteToken`(신규 가입 `insertSignup` 시 필수).
- **appUser 라우트**: Expo `(auth)/invite/[clientNameEnglish]` (`app/(auth)/invite/[clientNameEnglish].tsx`) — 선택 쿼리 `email` 있으면 즉시 `getInviteInfo`, 없으면 `invite-email`에서 입력 후 조회. 스택 등록: `(auth)/_layout.tsx` 의 `invite/[clientNameEnglish]`.
- 신규 가입: `getInviteInfo` → (앱) invite-email 확인 단계 → `insertSignup` 등
- 기존 사용자: `getInviteInfo → updateAcceptInvite`(TEMP 토큰)
- `InviteInfoResponse`: `inviteName`(NOT inviterName), `inviteRole`(NOT role), `registeredUser`, `expired`
- `InviteSignupRequest`: `userInviteNo`·`inviteToken`·`userName`·`mobileAuthKey`·`password`·`gender`·`birthDate`(YYYYMMDD)·`termsAgreeList`(NOT termsAgreed)
- **`updateAcceptInvite` 응답 형식 (`InviteAcceptLoginResponse`)**: `LoginCompleteStepData` 필드(userNo·userCode·email·userName·userClientNo·clientNo·clientCode·clientName·orgnzName·userRole 등)와 `accessToken`/`refreshToken`/`expiresInSeconds?`/`issuedAt?`가 **한 단계로 평탄화**되어 내려온다 (NOT `LoginStepResponseV1` 의 nested `stepData`). 소비처는 `result` 자체를 LoginCompleteStepData 로 취급한다 (`isLoginCompleteStepData(result.stepData)` 가드 사용 금지).
- **webAdmin 초대 수락 자동 로그인** (`features/auth/login/useSelectClientHandlers.tsx` `handleAcceptInvite`): `updateAcceptInvite` 200 → `mapLoginResultToUserContext(result)` + `setAuth(user, AT, RT, currentClient)` → `runLoginFollowUpOrRecover`(실패 시 `clearAuth`) 안에서 `refreshAuthContextFromServer()` → `setPendingClientList(null)` → 성공 alert `${clientName} ${orgnzName}의\n초대를 수락하였습니다.`(공백 구분자, 줄바꿈은 `\n`) → `navigateAfterLoginByRole(user.userRole, navigate)` 로 수락한 회사로 즉시 전환. 별도 `getSelectClient` 재호출 없음.
- **webAdmin 초대 거절** (`handleDeclineInvite`): `alert.confirm`(빨강 경고) → `updateRejectInvite` 200 → `removeInviteFromPendingList` → 성공 alert `${clientName} ${orgnzName}의\n초대를 거절하였습니다.`(`InviteRejectResponse` 의 `clientName`/`orgnzName` 우선, 폴백은 LoginClientItem 값).
- **webAdmin 초대 에러 UX** (`features/auth/inviteApiError.ts`): `getInviteInfo`·`insertSignup`에서 `31804` → alert + 로그인(`/`) 이동. `updateAcceptInvite`/`updateRejectInvite`(회사 선택)에서 stale(`31801`·`31802`·`31805`·`31806`) → pending 목록 제거. 메시지는 서버 `message` 우선.
- **appUser 초대 수락** (`appUser/src/features/auth/select-org/useInviteResponse.ts` `handleAccept`): `updateAcceptInvite`(평탄화 `InviteAcceptLoginResponse`) 응답을 `applyAppLoginStepResult({ stepNo: 99, stepData: result, accessToken: result.accessToken, refreshToken: result.refreshToken }, { currentStep: 2, successMessage })` 로 넘겨 **AT/RT 를 step 99(LOGIN_COMPLETE) 형태로 래핑해 즉시 로그인** 처리한다(별도 `getSelectClient` 재호출 없음). webAdmin `handleAcceptInvite`(`setAuth` → `refreshAuthContextFromServer`)와 구현 경로는 다르나 '수락 = 즉시 로그인' 정책은 동일하다.

## LOGIN CLIENT_SELECT (appUser)

- `tempToken → authStorage.setToken → select-org → getSelectClient()`
- `authFlowStore`: 다단계 플로우 상태 (`foundEmailList`·`resetPwData`·`clientSelectList`)

## mobileAuth

- 공개: `insertSmsAuth(authType: SU|FI|FP)` / `updateSmsAuthVerify`
- 인증: `insertAuthSmsAuth(authType: CP|CW|MU)` / `updateAuthSmsAuthVerify`
- MU(PII 마스킹 해제): `grantMaskUnlock { authKey, unmaskingReason }` → 10분 TTL
- USER(U) 역할 grant 차단 → appUser에서 미사용 (webAdmin 전용)
- **webAdmin**: `grantMaskUnlock` / `revokeMaskUnlock` 응답(성공) 이후에 로컬 마스킹 세션·React Query 활성 쿼리 갱신 — 순서·파일은 `fe/.claude/knowledge/webadmin.md` §PII 참고 (OpenAPI는 HTTP 계약만, 캐시 전략은 FE)

## 로그인 후 returnTo (webAdmin)

- **딥링크 복귀 지원**: 미인증 상태에서 보호된 라우트 진입 시 `authGuard`·`authenticatedLayoutGuard`·`permissionGuard`가 `redirect({ to: '/', search: { redirect: window.location.pathname } })`로 현재 경로를 저장
- **`navigateAfterLoginByRole`** (`features/auth/authSessionNavigation.ts`): 로그인 후 `router.state.location.search['redirect']`를 읽어 `isSafeReturnTo` 검증(`/`로 시작·`//` 차단·CRLF 차단·`http`·`javascript:` 차단) 통과 시 해당 경로로 이동. 참가자(`U`)는 returnTo 무시하고 access 안내로 강제 이동
- **`permissionGuard`**: `userRole` 미확인 시 `{ to: '/', search: { redirect: pathname } }` — 로그인 후 원래 경로로 복귀 지원. 권한 부족(역할은 있지만 권한 없음)은 `/error/403`으로 이동

## UserRole

- 서버 API `userRole` = **codeId** (`'O'|'R'|'A'|'U'|'P'`)
- Zustand store `user.userRole` = **동일 codeId**
- O=총관리자, R=대표관리자, A=관리자, U=일반, P=운영파트너
- `mapServerUserRoleToUserRole`: codeId + 서버 문자열 형태 `userRole`(OWNER/ADMIN/…) → codeId 정규화
- R(대표관리자): 기능 권한은 O와 동일(`ROLE_PERMISSIONS` 동일 키). **단, 접근 범위는 본인 테넌트(회사) 한정** — O(총관리자)는 모든 테넌트 cross-access 가능(Global scope), R은 자기 테넌트 한정(Tenant scope)
- `ROLE_PERMISSIONS` 키도 codeId 사용

## 설계 결정 WHY (코드 주석에 분산된 근거의 집약 — 떠난 뒤에도 남는 이유)

- **왜 Web Locks 인가 (BroadcastChannel 대신)** — `shared/lib/auth/withLock.ts`. BroadcastChannel 은 *메시징*만 — 임계구역 보호 불가. 다탭 동시 401 시 같은 RT 로 refresh 2회 → RT rotation race 로 한쪽 invalid. Web Locks `exclusive` 는 한 탭만 진입(타 탭 queue) → race 와 **서버 refresh 부하 자체**를 차단. 미지원 브라우저는 락 없이 실행(epoch 검증이 2차 방어).
- **왜 `authEpoch` 를 두 번 증가시키나** — `app/api/setup.ts` `clearTokens` 주석: 키 제거 직후 1차 증가 → `onAuthError`→`clearAuth` 도착 *전*의 in-flight 응답이 동일 epoch 로 성공 처리되는 걸 차단. `clearAuth` 에서 2차 증가(스토어 정리와 원자성). 한 번만 올리면 그 사이 갭에서 stale 응답이 적용될 수 있다.
- **왜 foreign-kick 은 sessionStorage 인가** — `storage.ts` `AUTH_FOREIGN_KICK_KEY`. 다른 탭이 *다른 계정*으로 로그인하면 공용 localStorage 는 상대 토큰 — 이 탭만 미인증 처리해야 하는데 `clearAuth` 로 localStorage 를 지우면 **정상 탭 세션까지 깨짐**. sessionStorage 는 탭별 격리라 "이 탭만 kick" 표현 가능. 로그인 성공·명시적 로그아웃 시 해제.
- **왜 `pickRefreshTokenForApi` 는 user 불일치 시 메모리 RT 인가** — `storage.ts` 주석: 디스크 persist 가 아직 옛 계정인데 메모리는 새 로그인인 타이밍 — 디스크 RT 로 refresh 하면 실패→`clearAuth` 연쇄. `diskUserId !== meId` 면 메모리 RT 가 현재 user context 와 일치하는 유일한 토큰. (동일 계정 다탭은 평소처럼 디스크 우선)
