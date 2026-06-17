# @repo/api 레퍼런스

> 현재 코드베이스 기준. 실제 코드(`packages/api/src/`)가 항상 진실.

## API 함수 헬퍼 (4종)

`@repo/api` 모듈 함수는 `http/api-client.ts`의 4종 헬퍼로 작성:

| 헬퍼 | URL 빌더 | 용도 |
|------|---------|------|
| `apiPost<T>(ep, body?, opts?)` | `buildApiUrl` → `/{clientType}/v1/...` | 일반 비즈니스 API |
| `apiPostSys<T>(ep, body?, version?)` | `buildSysApiUrl` → `/sys/v1/...` | 시스템 공통 API |
| `apiPostBlob(ep, body?, opts?)` | `buildApiUrl` | 파일/엑셀 다운로드 (Blob) |
| `apiPostFormData<T>(ep, file, body?, opts?)` | `buildApiUrl` | 파일/엑셀 업로드 (multipart) |

`opts?: { version?: ApiVersion }` — API 버전 오버라이드용 선택적 파라미터. 대부분의 호출에서 생략.

`apiPostSys`: Gateway **`v3/api-docs`(BIZ)** 에 `/sys/v1/...` 가 없어 `pnpm openapi` 교집합·요청 타입 대조에서 제외된다. 산출물 **`sysCalls`** 참고; 계약은 수동 동기화.

- `getHttpClient().post` · `postExcelBlob` · `uploadExcelMultipart` 직접 사용 **금지** (**SSE·스트림 제외**)
- URL 빌더: **`packages/api/src/config.ts`** — `buildApiUrl`, `buildSysApiUrl`
- API 헬퍼 4종: **`packages/api/src/http/api-client.ts`** — `apiPost` · `apiPostSys` · `apiPostBlob` · `apiPostFormData`

### SSE (webAdmin만, `@repo/api` 모듈 밖)

- `POST /sys/v1/sse/connect` — 스트림이라 `apiPost*` 불가. `buildSysApiUrl('/sse/connect')` + `@microsoft/fetch-event-source` + Bearer.
- webAdmin 소비처에서 URL·`getApiConfig` 조립은 **`@/shared/config/api`** re-export 경유 (`useNotificationSSE`).
- 알림 **목록**은 비즈 `apiPost` (`/web/.../notifications/...`), SSE·일부 시스템 API는 **`/sys`** — `fe/CLAUDE.md` · `knowledge/webadmin.md` 참고.

## SearchDto.searchKey (Gateway BaseVO)

- Gateway OpenAPI의 공용 **`SearchDto`** 는 `searchKey`·`searchValue`·`searchType`만 두고 **`searchKey` 타입은 `string`** — 허용 토큰은 엔드포인트·도메인마다 백엔드 구현이 정본이다.
- 프론트에서 임의 리터럴을 흩뿌리지 말고, **`@repo/api`에 도메인별 유니온·빌더**로 고정한다(예: 행사 `event.SearchDto`, 참가자 `EventParticipantSearchListItemV1`).
- 구성원 목록 `getUserList`(`MemberListRequest`)는 **`searchList`(`UserSearchDto`) 경로가 정본**. searchKey 화이트리스트: `USER_NAME`·`EMAIL`·`MOBILE_NO`(=**E only**, 해시 equals, LIKE 미지원) / `USER_CODE`(=**E/L**, equals + LIKE 부분검색). top-level `userName`·`email`·`userCode` 필드는 사용하지 않는다. `@repo/api/member.UserSearchDto` 사용.
- **대표관리자 위임 후보** `getRepresentativeDelegationCandidateList` — **`searchList` 없음**. 요청 필수: `clientNo`. 선택: `pageNum`·`pageSize`(0=전체). 응답 `RepresentativeDelegationCandidateV1.userRole`은 **항상 `'A'`**(관리자) — server-docs·`@repo/api/user-manage` `userRole: 'A'` 정합. 응답에 `officePosition`·`officeDuty`(직급/직책 codeId) 포함(OpenAPI). server-docs `userManageController.html` §9 정본. FE는 팝업 진입 시 전체 조회 후 **DataGrid 라디오 단일 선택**으로 노출(마스킹된 동명이인을 구성원 코드·조직·직급/직책으로 구별).

## 필드명 규칙

- **일시 필드**: `*At` (regAt, modAt, tokenExpireAt, issuedAt)
- **비즈니스 날짜**: `*Date` (`startDate`, `endDate`, `eventDeadlineDate`, `registrationDeadlineDate`, `inviteDeadlineDate`, `lastAnswerDate` 등 — `fe/CLAUDE.md` 필드명 규칙과 동일)
- **페이지네이션**: `totalCount` · `pageNum` (모든 API 응답 통일)

### 혼동 주의 필드명

| 올바른 필드명 | 흔한 오기 |
|-------------|----------|
| `inviteName` | inviterName |
| `inviteRole` | role |
| `termsAgreeList: [{termsNo, version}]` | termsNoList: number[], termsAgreed |
| `reagreeTermsList` (login 응답 & getCheckReagree 응답 모두) | reinsertAgreeTermsList |
| `totalCount` | total |
| `insertClient` body | `termsAgreeList: [{termsNo, version}]` + `mobileAuthKey` |
| `insertEventParticipantInvite` (`EventParticipantInviteRequestV1`) | **필수:** `eventCode`, `userCode`, `userName`, `eventRole`, `inviteDeadlineDate`(YYYYMMDD). **선택:** `nickname`. **`mobileNo` 없음** — OpenAPI `EventParticipantInviteRequestV1`에 해당 프로퍼티 없음 |
| `insertSignup` (`InviteSignupRequestV1`) | **필수(8):** `userInviteNo`, `inviteToken`, `userName`, `mobileAuthKey`, `password`, `gender`(M/F), **`birthDate`**(YYYYMMDD 8자리, 미래 일자 불가), `termsAgreeList: [{termsNo, version}]`. **`birthDate`는 라이브 OpenAPI(`/v3/api-docs`) `InviteSignupRequestV1.required`에 미반영 stale** — server-docs(`inviteAcceptController.html` insertSignup §4·§6)가 정본. FE 코드(`packages/api/src/modules/invite.ts`)는 server-docs 정합. |
| `updateStateEventSchedule` (`EventScheduleDeleteRequestV1`) | server-docs(`eventScheduleController.html` updateStateEventSchedule) — **`eventScheduleCode` 1-key 진입** (권한 anchor `selectScopeByEventScheduleCode` + dataScopeWhere). OpenAPI `required: 7개`(`eventScheduleCode`·`eventDate`·`startDatetime`·`endDatetime`·`scheduleType`·`scheduleName`·`departurePlaceName`) — **`eventCode` 없음**(`departureLatitude`·`departureLongitude`는 properties엔 있으나 required 아님). FE 는 OpenAPI fat VO 필드를 그대로 전송. |
| `updateEventOptionScheduleSet` (`EventOptionScheduleSetUpdateRequestV1`) | server-docs(`eventOptionScheduleController.html` updateEventOptionScheduleSet) · OpenAPI 모두 **`optionScheduleNo` 1-key 진입** (권한 anchor `selectScopeByOptionScheduleNo`). OpenAPI `required: 7개`(`optionScheduleNo`·`eventDate`·`optionScheduleName`·`registrationDeadlineDate`·`startDatetime`·`endDatetime`·`allTargetYn`) — **`eventCode` 없음**. |
| `updateStateEventOptionScheduleSet` (`EventOptionScheduleSetDeleteRequestV1`) | OpenAPI `required` 7종 — **`optionScheduleNo`·`eventDate`·`optionScheduleName`·`registrationDeadlineDate`·`startDatetime`·`endDatetime`·`allTargetYn`**. FE `toOptionScheduleSetDeleteRequest`(`optionScheduleDeletePayload.ts`) fat VO 전송 (`useDeleteSchedule` 패턴). |
| `EventOptionScheduleSetGetResponseV1.editableYn` | server-docs·OpenAPI에 없는 FE 전용 필드 → **optional**(`editableYn?: 'Y' \| 'N'`). 소비처(`OptionScheduleSetModal.tsx`)는 `=== 'Y'` 조건으로 undefined 안전하게 처리. |
| `EventRoomAssignmentListDtoV1.userName` | server-docs·OpenAPI에 없는 FE 전용 필드 — **존재하지 않음**. 소비처는 `nickname ?? ''` 패턴으로 처리. |
| `EventTransportParticipantDtoV1` · `EventTransportAssignedDtoV1` 참가자명 | OAS 확인: 참가자 이름 필드는 **`nickname`** (not `userName`). `officePositionName`·`officeDutyName`은 OAS에 없음 — `event-transport.ts` `EventTransportMemberBase`에 `nickname` 단일 필드. 소비처 `TransportAssignmentModal.tsx`는 `p.nickname ?? ''` 사용. |
| `insertEventTransport` (`InsertEventTransportRequest`) | OAS `required`에 `eventTransportNo` 포함(BaseVO PK artifact). **insert 시 PK 없음** — FE는 미전송(`event-transport.ts` 주석). E2E·`useInsertEventTransport` 동일. |
| `getEventTransportAssignmentList` · `searchList.searchKey` | OAS `SearchDto.searchKey: string`(enum 없음). server-docs 화이트리스트: **`NICKNAME`** 단독(PII hash equals). FE 타입 `'NICKNAME'`, `searchType: 'E'` 고정. `USER_NAME`/`EMAIL`/`USER_CODE`/`MOBILE_NO` 는 이 엔드포인트 화이트리스트가 아님. |
| `downloadInviteTemplate` · `uploadBulkInvite` (`user/file/*`) | OWNER(O) 전용 optional **`targetClientNo?: number`**. 미지정 시 본인 회사. 비-O는 FE가 미전송(서버 JWT 회사 강제). FE SSOT `features/company/group/invite/useInviteMemberFile.ts` — **양식·업로드 동일 스코프** (`useIsServiceOperator` 분기). |
| `DownloadExcelMemberListRequest` (`user/file/downloadExcelMemberList`) | OWNER(O) 전용 **`targetClientNo?: number`** 추가. 미지정 시 본인 회사. |
| `EventUnsignedParticipantSearchRequestV1` (`event/participant/getEventUnsignedParticipantList` · 엑셀 다운로드) | **`targetClientNo` 미전송** — 백엔드 확인(2026-06-13): 미가입자 목록은 `eventCode`로 회사를 **서버가 자동 매칭**하므로 클라이언트 회사 스코핑 불필요. 과거 FE 가 보내던 `targetClientNo`(스펙 미문서화 드리프트)는 codegen 갭 재검증에서 제거됨. **`pageStart?: number`** 는 OpenAPI BaseVO 필드로 codegen Pick 에 포함. |
| `getMyClientEventSummaryList` (`mypage/getMyClientEventSummaryList`) | appUser 전용 — 회사별 행사 요약 목록. **요청 body 없음**, 응답 `PageResponse<MyClientEventSummaryDtoV1>`. 필드: `clientName`, `clientCode`, `clientNo`, `orgnzName?`, `orgnzCode?`, `orgnzNo?`, `invitedEventCount`, `participatedEventCount`, `notParticipatedEventCount`. |
| 행사 참가 식별자 — appUser 현행 스펙 | appUser 참가 플로우 4종 요청이 모두 **`eventCode: string`**: `mypage/updateAccept·RejectEventInvite`(`EventInviteRequestV1.eventCode`), `step/updateEventParticipation`(`EventParticipationRequestV1{eventCode,participationStatus}`), `step/updateParticipantUniform`(`ParticipantUniformRequestV1{eventCode,uniformOptionNo}`). 응답 `EventInviteAcceptResponseV1`도 `eventNo`→**`eventCode`**. **Step stepData**(`PendingEventStepData`·`UniformOptionStepData`·`ScheduleOptionStepData`)는 `eventNo` 미포함·`eventCode`만 보유. **FE 소비**: 상세 수락/거절은 라우트 파라미터 `id`(=eventCode)로 호출(`useEventDetailPage`→`useAccept·RejectParticipation`), 로그인 Step3/4는 `stepData.eventCode`. ⚠ stepData 는 OpenAPI상 opaque `{type:object}` → 필드 정합은 server-docs `loginStepController.html` §6 TS interface 가 정본(`pnpm openapi` 미검출). |
| `updateEventSchedule` (`EventScheduleUpdateRequestV1`) | OpenAPI `required: 7개`(`eventScheduleCode`·`eventDate`·`startDatetime`·`endDatetime`·`scheduleType`·`scheduleName`·`departurePlaceName`) — **`eventCode` 없음, `eventScheduleCode` 1-key 진입**(`departureLatitude`·`departureLongitude`는 required 아님). `scheduleDate`/`scheduleLocation`/`allDayYn`/`personalScheduleYn`/`noticeContent`/`includeCancelledYn` 비-스펙 필드명 금지. |
| `updateCancelEventSchedule` (`EventScheduleCancelRequestV1`) | OpenAPI `required: 2개`(`eventCode`·**`eventScheduleCodeList: string[]`**) — **다건 취소 구조**. 단건 호출 불가. |
| `getEventScheduleParticipantSummary/CandidateList/RegisteredList` | OpenAPI 모두 **`eventScheduleCode` 1-key 진입**. Candidate/Registered는 optional `searchKeyword`·`orgnzNo` + 페이지네이션. |
| `downloadExcelEventScheduleParticipantTemplate` (`EventScheduleParticipantExcelTemplateRequestV1`) | 필드 2개(`eventCode`·`eventScheduleCode`) — FE 타입 둘 다 필수. |
| `getEventScheduleList` 응답 행 (`EventScheduleListDtoV1`) | properties: **`eventScheduleNo`(PK)·`eventScheduleCode`(자연키)** + 일정 본문. `scheduleNo`/`scheduleCode` 는 이 목록행 DTO에선 비-스펙(통합행 **`EventScheduleUnifiedDtoV1`만 `scheduleNo`/`scheduleCode`** 사용 — OAS 확인). 응답이 `EventScheduleDateGroupDtoV1[]` 일자별 그룹 형태 → 각 그룹의 `scheduleList[]` 평탄화 후 행 접근. |
| `getOrgnzList` (`OrgnzManageListRequest.searchList`) | server-docs(`orgnzManageController.html` getOrgnzList) — 화이트리스트: **`ORGNZ_NAME`(조직명) / `ORGNZ_CODE`(조직코드)**, searchType `E`/`L`. `CLIENT_NAME`/`CLIENT_CODE` 는 `getClientList` 토큰이므로 혼용 금지. SearchListNormalizer.forOrgnz — 100자 truncate, blank drop. |
| `getRepresentativeDelegationCandidateList` | **`searchList`/`searchKeyword` 없음** — `clientNo`(필수) + `pageNum`/`pageSize`(0=전체). 응답 `userRole` **항상 `'A'`**(ROLE=A ∧ membership_status=A 필터). `getUserList` searchList와 **별개**. server-docs `userManageController.html` §9. FE: 팝업 오픈 `useQuery`, OWNER cross-client 시 `orgnzClientNo` |
| `getEventParticipantDetail` (`EventParticipantDetailRequestV1`) | 요청 키 **`userClientNo`** (not `participantNo`). **`eventCode` + `userClientNo`** 2필드. server-docs `eventParticipantController.html` §6·OpenAPI·`@repo/api/event-participant` 정합. |
| `updateUser` (`UserUpdateRequestV1`) body | **`userClientNo`** — userNo (OpenAPI·server-docs 동일) |
| `updateProcessLeave` / `updateCancelLeave` (`UserLeaveRequestV1`) body | **`userClientNo`** — userNo (OpenAPI·server-docs 동일) |
| `getClientSubscription` 요청 (`ClientSubscriptionRequestV1`) | OAS `required: ['planNo','subscriptionNo']`는 Java VO 상속 artifact (OnSearch 검증 그룹에서 미검증) → TS optional 유지. 유효 필드: `subscriptionNo?`·`planNo?`·`billingCycle?`·`changeReason?` + BaseVO 페이지네이션(`pageNum?`·`pageSize?`·`pageStart?`·`searchList?`). `getSubscriptionPlan`은 별도 `{ planNo }` 전송. |
| `updateClient` 요청 (`UpdateClientRequest`) OAS 편차 | **`serviceStatus?`** — OAS 미기재; `updateClient` 함수 파라미터 intersection(`& { serviceStatus?: Exclude<ServiceStatusCode, 'W'> }`)으로만 전달. 인터페이스에는 없음. OWNER 전용, 'W' 회귀 불가(34006). **`bizRegNo: string`** — required (OAS 동일). 상세 화면 `detail.bizRegNo`에서 공급. **`representativeName: string`** — FE required, OAS optional. wire 안전(FE가 항상 전송). `pageNum/pageSize/pageStart/searchList` — OAS BaseVO 상속 artifact, TS 인터페이스 미포함(verify tool non-strict 모드에서 optional-only OAS 필드 무시). |
| `Client` 인터페이스 (getClient 응답, `ClientVO`) | server-docs(`clientController.html` §5) 기준 필드: **`clientType: string`**(필수, "C: Corporate"), **`changeReason?: string`**(선택, 수정 이력), **`regUserNo: number`**(필수), **`modUserNo: number`**(필수). `clientCode`·`clientStartDate`·`representativeTelephoneNumber`·`zipCode`·`address` — server-docs 모두 **필수**. |
| `EventRoom` 요청 타입 | `eventNo` **없음** — server-docs·OpenAPI 직접 확인. **`EventRoomDashboardRequestV1`**: `eventCode` + `stayDate`(YYYYMMDD). **`EventRoomDeleteBulkRequestV1`** (`deleteBulkEventRoom`): **`eventRoomStayNo` + `eventRoomNoList` + `reasonText?`만** — OpenAPI writable 필드만 TS·호출부에 유지(BaseVO `regAt`/`searchList`/`pageNum` 등 상속 artifact 금지). **`deleteEventRoomAssignment`**: `eventRoomStayNo` + `userClientNoList` + `reasonText?`. 객실 메타 삭제(`deleteBulkEventRoom`·`insertInitEventRoom` 등)는 **알림톡 미발송** — 배정 해제(`deleteEventRoomAssignment`)만 알림 대상. |
| `EventRoomStayListDtoV1` 응답 필드 | OAS 4필드: **`eventRoomStayNo`·`stayDate`·`roomCount`·`assignedCount`**. `getEventRoomDashboard`의 `tempAssignedCount`/`unassignedCount`와 **혼용 금지**. `RoomInfoLoadModal` — 일정·전체 객실·잔여(`roomCount - assignedCount`) 3컬럼만 |
| `updateStateEventOptionScheduleItem` 요청 (`EventOptionScheduleItemDeleteRequestV1`) | OpenAPI `required` 6종 — **`optionScheduleItemNo`·`itemName`·`maxParticipantCount`·`sortOrder`·`startDatetime`·`endDatetime`**. FE `toOptionScheduleItemDeleteRequest` fat VO 전송. |
| `updateCancelEventOptionScheduleItem` 요청 (`EventOptionScheduleItemCancelRequestV1`) | delete 와 동일 6필드 (OAS fat VO). |
| `updateEventOptionScheduleItem` 요청 (`EventOptionScheduleItemUpdateRequestV1`) | **`{ optionScheduleItemNo, itemName, maxParticipantCount, detailList }` 전송** — server-docs A-08 auth anchor `#request.optionScheduleItemNo`. `optionScheduleNo` 불포함(FE 송신 금지). 라이브 OAS `required` 4종 동일 — **FE·OAS·server-docs 정합**. |
| `getToday` 응답 (`TodayGetResponseV1`) | `eventList: TodayEventListDtoV1[]` **단순 배열** (페이징 래퍼 없음). **2026-06(server `d1ea257`)**: 최상위 `firstEventDday` **제거** → 행사 단위(`TodayEventListDtoV1`·`TodayEventDetailDtoV1`)로 `firstEventDday`("D-DAY"/"D-N") + `weatherInfo` 부착, 일자별 `EventScheduleDateGroupDtoV1.weatherInfo` 추가. **`eventDetail.scheduleDateGroup` 은 단일 객체**(서버 정본: 배열 `scheduleDateGroupList`→단일 `scheduleDateGroup`, OAS `TodayEventDetailDtoV1`. getToday 는 timestamp 1일치만 반환) — `@repo/api/today` 가 서버 필드를 그대로 받고, appUser 소비처(`useTodayPage`/`TodaySchedule`)는 배열을 기대하므로 단일 그룹을 `[group]` 으로 감싸 전달. `@repo/api`: `TodayWeatherInfo` 는 `schedule.ts` 호스팅(today.ts 재export). appUser `useTodayPage` 는 `eventList[0].firstEventDday` 로 MULTI case 3(ONGOING)/5(UPCOMING) 분기. **`pnpm openapi` 는 요청 필드만 검사** → 이 응답 DTO 드리프트(배열→단일 등)는 수동 Phase 3 로만 검출됨(`TodayEventDetail` 에 `KeysMatchServer` 가드 없음). |
| `insertEvent` (`EventCreateRequestV1`) `country`/`areaLevel1` | OAS·server-docs insert **optional(선택)** — live OpenAPI `EventCreateRequestV1.required`(9종)에 미포함. `@repo/api/event` `InsertEventRequest`에 `country?: string`·`areaLevel1?: string` 타입(optional). **FE 폼 밸리데이션**: `country`·`areaLevel1` 비어있는지 여부로 검증하지 않고 **좌표(위도·경도) 비-0 체크만** 사용 — 나라 전체(`대한민국`·`아이슬란드` 등) 선택 시 `areaLevel1`이 빈 문자열로 전송될 수 있음(`parseGooglePlaceRegion` 결과, 서버 optional이라 수용). `updateEvent`에는 해당 필드 없음. |
| `EventScheduleListDtoV1` · `EventScheduleCreate/UpdateRequestV1` · `EventOptionScheduleItemDetailRequest/Response` 위치 필드 | 비이동 일정도 **`departurePlaceName`**(필수)로 표현. `placeName` / `placeLatitude` / `placeLongitude` 모두 OAS·server-docs에 없음. 길 안내는 **`departurePlaceGuideText`·`arrivalPlaceGuideText`** 출발/도착 분리(2026-06 서버 분리 — 구 단일 `placeGuideText` 폐기, 비이동 일정은 `departurePlaceGuideText` 사용) |
| `ScheduleListItem` 의 `scheduleShareYn` | OAS·server-docs 양쪽에 없음 — **행사 단위로 이관**. `EventScheduleDashboardResponse` / `EventScheduleShareResponse` / `EventScheduleParticipantSummaryResponseV1` / `EventListDtoV1`에서만 노출 |
| `boardingDeadlineTime` (`ScheduleListItem` · `EventScheduleUnifiedDtoV1`) | HHMM 4자리 선택 필드(OAS `string` — 포맷 미기재, FE는 `event-transport.ts`·`formatHm`과 동일 표기). **MV 이동 일정** + **토큰 사용자 배정 교통수단** 있을 때만 내려옴. `@JsonInclude(NON_NULL)` — 비MV·미배정 시 키 자체 누락. |
| `EventParticipantListDtoV1.awardItemType` · `EventParticipantDetailResponseV1.awardItemType` · `EventParticipantDetailUpdateRequestV1.awardItemType` | 공통코드 **AWARD_ITEM_TYPE** codeId — `string`(응답은 `string \| null`). 실제 서버 값은 약어: `'PL'`(상패) · `'TR'`(트로피) · `'MD'`(메달) · `'CU'`(직접입력). 소비처는 `useCodeList('AWARD_ITEM_TYPE')`으로 옵션 목록 공급. |
| `EventTransportScheduleListItem.scheduleCategory` | `string` 타입. 서버가 서버사이드로 계산해 내려줌. 알려진 값: **`'CANCELLED'`**(appUser `useTransportSchedule.ts`에서 취소 여부 분기 비교). 공통코드 미등록 — codeId 아님. `scheduleSourceType`(`SCHEDULE`\|`OPTION_SCHEDULE`)이 일정 구분 코드 역할. |
| `LoginClientItem.inviteStatus` | 공통코드 **ACCEPT_STATUS** 4종 전체: `'A' \| 'W' \| 'R' \| 'E'` (W=대기/A=수락/R=거절/E=만료). OAS `loginController`는 enum 미명세. `'A' \| 'W'`만으로 narrowing 금지 — R(거절)·E(만료)의 서버 필터링이 명세에 없으므로 4종 전부 허용해야 안전. |
| `EventOptionScheduleTargetCandidate/RegisteredDtoV1` · `EventOptionScheduleParticipantCandidateDtoV1` | **`participantName`** + **`officePosition?`**/**`officeDuty?`** (live OpenAPI 3개 스키마 확인 — 과거 단일 `officeLabel` 폐지, 다른 모듈과 동일하게 직급/직책 분리). 그리드 표기 시 codeId → codeName 은 `useCodeList('OFFICE_POSITION'/'OFFICE_DUTY')` 맵 주입으로 resolve — `@repo/api/event-option-schedule` 정합. |
| `ClientManageListItem` (`getClientManageList` 응답) | 표시 필드 **`representativeName`** (OAS). `ceoName` 없음 |
| `UserInviteRequestV1.userRole` (`insertInviteUser`) | OAS `type: string`(enum 미명세) — `@repo/api/user-manage`의 `userRole: string` 정합. 서버가 `'U'\|'P'`만 허용한다는 명세가 없어 **좁은 union narrowing 금지**(유효 값 거부 위험). |
| `UserInviteRequestV1` 행사 동반 초대 필드 (`insertInviteUser`) | `eventNo` 동반 시 `eventRole`(O/P)는 **조건부 필수**(FE `inviteMemberSchema` `superRefine` 검증). **`eventNickname`(참가자명/별명)은 선택** — 미입력(빈값) 시 **서버가 구성원명으로 폴백**. OpenAPI static `required`엔 셋 다 없음 → `@repo/api/user-manage` 셋 다 `optional`(정합). **FE 소비(`InviteMemberPopup`+`useGroupInviteMember`)**: `eventNickname` 은 `values.eventNickname?.trim() ?? ''` 로 **빈값 그대로 전송**(FE userName 폴백 제거 — 폴백은 서버로 일원화). 행사 제목(폼 `eventTitle`)은 서버 미전송(`eventNo`로 식별). ⚠️ server-docs HTML `userManageController.html` 은 아직 "eventNickname 함께 필수"(구버전) — OpenAPI·팀 확정이 정본. |

### 행사 (OpenAPI `EventListDtoV1` · `EventCreateRequestV1` 등)

- **목록 행** `getEventList` → `list[]`: `scheduleExistsYn` / `participantExistsYn`(Y/N). **`scheduleCount` / `participantCount`는 스펙에 없음**.
- **`getEventList` 요청 `ongoingOnly?: boolean`**: `true` 시 준비중(P)·진행중(IP) 행사만 반환 — 완료·취소 제외. `progressStatusList`와 AND 교집합. `selectEventPopupListBase`·`buildSelectEventPopupSearchRequest`의 두 번째·마지막 파라미터로 전달(`MemberList` 구성원 초대 팝업 = `partial` 모드에서 `true` 고정). `progressStatusList: ['P','IP']` 직접 하드코딩 금지 — 이 필드 사용.
- **등록·수정** `insertEvent` / `updateEvent`: Gateway 스키마의 행사 본문에 **길 안내 필드 자체가 없음**. 길 안내·안내 문구는 **`eventDescription`에 병합**해 보냄 (일정 도메인은 길 안내를 `departurePlaceGuideText`·`arrivalPlaceGuideText`로 분리 — 혼동 금지).
- **`getEventEditPreview` 응답 (`EventEditPreviewResponse`)**: `closeFlags?: EventCloseFlagDtoV1` (마감 상태 플래그) — server OpenAPI `EventEditPreviewResponseV1`에만 존재. `deadlineConflicts`(하위 마감 충돌)는 OpenAPI 미반영이라 FE 미보유(서버 배포 후 추가), `closeFlags`도 `getEvent`(EventDetailResponseV1)엔 없음 — 편집 미리보기 응답 전용
- **`EventCloseFlagDtoV1`** (`getEventEditPreview` 응답 전용 — server `EventEditPreviewResponseV1.closeFlags`): `eventClosedYn` · `attendanceEditableYn` · `optionEditableYn` · `uniformEditableYn` · `adminOverrideAvailableYn` (각 `'Y'|'N'`) · `effectiveInviteDeadlineDate?` (YYYYMMDD) · `roomAutoConfirmPendingYn` — **`roomEditableYn` 없음** (server-docs·OpenAPI 스키마에 필드 없음)
- **`insertEvent` 요청 (`InsertEventRequest`)**: `country` · `areaLevel1` 서버·OAS **optional(선택)** (`string?`) — live OpenAPI `EventCreateRequestV1.required` 미포함. FE 폼은 좌표 비-0 여부만 검증 — 나라 단위 장소 선택 시 `areaLevel1`이 빈 문자열로 전송될 수 있음(서버 optional이라 수용). `clientNo?: number | null` — CLIENT scope 미지정 시 서버가 `tokenClientNo` 자동 사용. OWNER(GLOBAL scope)는 타 회사 PK 명시로 cross-tenant 등록 가능 (Option A, Tenant Guard TENANT_DIRECT mode)

## 엔드포인트 URL

- SSE (실시간 알림): `POST /sys/v1/sse/connect` (NOT `/web/.../sse/connect` — Gateway 시스템 라우트)
- Token refresh: `POST /session/refresh` (NOT `/login/refresh`, NOT `/auth/refresh`). 구현: `http/refresh.ts` — **같은 탭** `isRefreshing`+큐; **다 탭**은 `wrapTokenRefreshExecution`(webAdmin: Web Locks + `runRefreshOnce`). 선택: `getRequestAbortSignal`·`getAuthEpoch` — 진행 요청 취소·`SESSION_SUPERSEDED` / `REQUEST_ABORTED`
- getSwitchClient: `/step/getSwitchClient`
- mobileAuth 공개: `/mobileAuth/insertSmsAuth` (authType: SU|FI|FP), `/mobileAuth/updateSmsAuthVerify`
- mobileAuth 인증: `/mobileAuth/insertAuthSmsAuth` (authType: CP|CW|MU), `/mobileAuth/updateAuthSmsAuthVerify`
- `insertSmsAuth` 조건부 필드: `name?`(FI 필수) · `email?`(FP 필수)

## BIZ_ERROR_CODES 주요 참조

`src/constants.ts`에 모든 에러 코드 정의:

| 코드 | 상수명 | 처리 |
|------|-------|------|
| 13005 | TOO_MANY_REQUESTS | 레이트리밋 — `getUserContextAfterSwitchWithRetry` 지수 백오프, `useGetMe` 에러 분기 |
| 31001 | LOGIN_FAILED | 로그인 실패 — FE 직접 분기 없음 (`getApiErrorMessage` 서버 메시지 표시) |
| 31005 | NO_CLIENT_ASSIGNED | `getApiErrorMessage`로 서버 메시지 표시 |
| 31006 | SAME_CLIENT_SWITCH | 동일 회사 전환 |
| 31022 | USER_AUTH_REVOCATION_FAILED | 인증 해제 실패 |
| 31104 | EMAIL_DUPLICATED | 이메일 중복 (회원가입) |
| 31106 | BUSINESS_DUPLICATED | 사업자등록번호 중복 |
| 31201 | PHONE_NUMBER_EMPTY | 휴대전화번호 미입력 |
| 31401 | SMS_AUTH_NAME_EMPTY | insertSmsAuth(FI) — name 미입력 |
| 31402 | ACCOUNT_NOT_FOUND | 아이디/비밀번호 찾기 — 일치 계정 없음 (범용) |
| 31403 | ACCOUNT_NOT_FOUND_BY_NAME | insertSmsAuth(FI) — name+phoneNumber 일치 계정 없음 |
| 31404 | ACCOUNT_NOT_FOUND_BY_EMAIL | insertSmsAuth(FP) — email+phoneNumber 일치 계정 없음 |
| 31405 | SMS_AUTH_EMAIL_EMPTY | insertSmsAuth(FP) — email 미입력 |
| 31703 | TERMS_VERSION_MISMATCH | invalidateQueries + 재시도 |
| 31014 | REFRESH_TOKEN_EXPIRED | RT 만료 → 재로그인 |
| 31015 | REFRESH_TOKEN_INVALID | RT 변조 등 → 재로그인 |
| 31016 | REFRESH_TOKEN_REUSE_DETECTED | RT 재사용 감지 — 전체 무효화 |
| 31017 | DEVICE_CONFLICT | Alert 강제로그아웃 |
| 31018 | DEVICE_MISMATCH | deviceId 불일치 → 재로그인 |
| 31019 | REFRESH_TOKEN_INACTIVE | 30일 미사용 자동 로그아웃 |
| 32014 | USER_DELEGATE_TARGET_NOT_ADMIN | 위임 대상이 관리자가 아님 |
| 32015 | USER_DELEGATE_SELF_NOT_ALLOWED | 자기 자신에게 위임 불가 |
| 32016 | USER_NOT_OWNER | 소유자가 아님 |
| 32017 | USER_NOT_IN_CLIENT | 해당 회사 소속이 아님 |
| 33003 | CODE_NOT_FOUND | 공통코드 미존재 |
| 34001 | CLIENT_NOT_FOUND | 회사 정보 미존재 |
| 34002 | CLIENT_ACCESS_DENIED | 회사 접근 권한 없음 |
| 34003 | CLIENT_MODIFY_DENIED | 회사 수정 권한 없음 |
| 34004 | SERVICE_STATUS_SAME | 현재 서비스 상태와 동일 — 전역 핸들러 서버 message 표시 |
| 34005 | SERVICE_STATUS_HAS_ACTIVE_EVENT | 활성 행사 존재 시 이용종료 불가 — 전역 핸들러 서버 message 표시 |
| 34006 | SERVICE_STATUS_WAITING_REGRESSION_FORBIDDEN | 이용대기(W) 회귀 불가(단방향 전이 차단) — FE에서 `nextStatus !== 'W'` 선제 차단 |
| 34007 | SERVICE_STATUS_INVALID | 허용되지 않은 이용상태 값(A/T 외) |
| 36002 | USER_ROLE_NOT_ALLOWED | USER(U) PII 차단 |
| 37001 | EVENT_NOT_FOUND | 행사 미존재 |
| 37019 | EVENT_REGISTRATION_DEADLINE_PASSED | 접수 마감일 경과 |
| 37105 | PARTICIPANT_ALREADY_REGISTERED | 이미 행사에 등록된 참가자 |
| 37106 | INVITE_ALREADY_PENDING | 이미 대기 중인 초대가 있음 |
| 37107 | USER_NOT_FOUND_IN_CLIENT | 해당 회사의 사용자를 찾을 수 없음 |
| 37110 | OPERATOR_INVITE_NOT_ALLOWED | 운영자는 초대 경로로 등록할 수 없음 |
| 37113 | INVALID_PARTICIPANT | 행사 참가자 검증 실패 |
| 37114 | OPERATOR_STATE_TRANSITION_NOT_ALLOWED | 운영자/불참 전이 규약 위반 |
| 37115 | ATTENDANCE_TRANSITION_LOCKED | 마감 후 전이 차단 |
| 37116 | UNIFORM_EXISTING_SELECTION_LOCKED | 마감 후 단체복 변경 차단 |
| 37117 | NICKNAME_DUPLICATED | 동일 행사 내 같은 이름의 참가자 존재 |
| 37401 | EVENT_TRANSPORT_NOT_FOUND | 교통수단 미존재 |
| 37402 | EVENT_TRANSPORT_CAPACITY_EXCEEDED | 좌석 초과 |
| 37403 | EVENT_TRANSPORT_ALREADY_ASSIGNED | 배정 인원 있어 삭제 불가 |
| 37404 | EVENT_TRANSPORT_REASSIGN_CONFIRM_REQUIRED | forceReassign=true 로 재요청 |
| 37405 | EVENT_TRANSPORT_TYPE_CHANGE_NOT_ALLOWED | 교통수단 유형 변경 불가 |
| 37406 | EVENT_TRANSPORT_DEADLINE_AFTER_DEPARTURE | 탑승마감이 출발 이후 |
| 37407 | EVENT_TRANSPORT_PARTICIPANT_NOT_ELIGIBLE | 배정 대상 참가자 아님 |
| 37301 | EVENT_ROOM_STAY_NOT_FOUND | 객실 숙박일(Stay) 미존재 |
| 37302 | EVENT_ROOM_NOT_FOUND | 객실 미존재 |
| 38002 | PII_MASK_UNLOCK_RATE_LIMITED | 1시간 5회 |
| 38003 | PII_MASK_UNLOCK_NOT_GRANTED | grant 없거나 만료 시 refresh 실패 |
| 50002 | USER_EMAIL_DUPLICATED | 이메일 중복 |
| 50003 | MOBILE_NO_INVALID | 휴대전화번호 형식 오류 |
| 50011 | USER_NOT_FOUND | 사용자를 찾을 수 없음 |
| 50021 | USER_LEAVE_NOT_REQUESTED | 탈퇴 미요청 상태에서 탈퇴 처리 불가 |
| 36009 | USER_REINVITE_NOT_ALLOWED | 재초대 불가 — 대상 status 부적격 |
| 36010 | USER_INVITE_CANCEL_NOT_ALLOWED | 초대 철회 불가 — 대상 status ≠ P |
| 31801 | INVITE_NOT_FOUND | 초대 미존재 또는 비활성 |
| 31802 | INVITE_EXPIRED | 초대 토큰 만료 (token_expire_date < 오늘) |
| 31803 | INVITE_EMAIL_NOT_MATCH | 본인 이메일과 초대 이메일 불일치 (updateAcceptInvite) |
| 31804 | INVITE_ALREADY_REGISTERED | 이미 가입된 계정 — `getInviteInfo`·`insertSignup` 공통. 로그인 후 `updateAcceptInvite` 경로 안내 |
| 31805 | INVITE_ALREADY_CLIENT_MEMBER | 이미 해당 회사 소속 (updateAcceptInvite) |
| 31806 | INVITE_ALREADY_PROCESSED | 이미 수락/거절된 초대 |
| 31808 | INVITE_VERIFICATION_FAILED | 회사 미존재·초대 미존재·사용완료·비활성 — enumeration 방어 단일 응답 |

> **31807 갭**: 의도적 미정의. `BIZ_ERROR_CODES.INVITE_*`·server-docs `inviteAcceptController.html` 양쪽에 매핑된 코드 없음. 서버에 새 초대 에러가 추가되면 31807 자리에 채우거나 31809+ 로 이어 붙인다 (FE 임의 정의 금지).

**webAdmin FE 소비 (초대 UX)**: `features/auth/inviteApiError.ts` (auth 도메인 implicit shared) — `31804` 로그인 유도, 회사 선택 stale `31801`·`31802`·`31806`·`31805` pending 제거.
| 60001 | ORGNZ_NOT_FOUND | 조직을 찾을 수 없음 |
| 60004 | ORGNZ_NAME_DUPLICATED | 조직명 중복 |
| 60010 | ORGNZ_HAS_MEMBERS | 구성원이 있는 조직은 삭제 불가 |

## 엑셀 업로드 응답 표준 (서버 UploadPayloadResponse)

모든 엑셀 업로드 API의 응답은 서버 필드명 그대로 사용:

| 서버 필드 | 설명 |
|----------|------|
| `success` | 업로드 성공 여부 (boolean) |
| `totalCount` / `successCount` / `failCount` | 건수 |
| `failRowList` | 실패 행 목록 (UploadFailRow[]) |
| `redisKey` | 실패 목록 다운로드용 키 (업로드 **응답**) |
| `failListExpireAt` | 키 만료 시각 |

UploadFailRow 필드: `sheetName`, `rowNumber`, `columnName`, `inputValue`, `failReason`, `errorCode`

해당 모듈: event-participant, schedule, user-file, orgnz, event-room

**주의**: 실패 내역 **다운로드 요청** 파라미터명은 `failListKey` (서버 `UploadFailListDownloadRequestV1`). 업로드 응답의 `redisKey` 값을 다운로드 요청의 `failListKey`에 넘기는 구조.

### 옵션일정 접수 대상자 엑셀 (schedule 모듈, webAdmin 연동)

`@repo/api/schedule`의 두 함수가 webAdmin `OptionScheduleTargetModal`(일괄등록 탭)에 연결됨:

| 함수 | 역할 | 소비처 |
|------|------|--------|
| `downloadExcelEventOptionScheduleParticipantTemplate()` | 양식 다운로드 (Blob) | `useOptionSchedulePersonnelManagement` → `useExcelDownload` |
| `uploadExcelEventOptionScheduleTarget(file, eventCode, optionScheduleCode?)` | **검증 전용**(DB 미기록), `UploadPayloadResponse` 반환(전체성공 시 `validatedUserCodeList`; 레거시 `string[]`는 normalize) | tabs: `useOptionSchedulePersonnelManagement` / staging: `useStagingBulkUpload` (`selectedEventCode`) |

- **업로드 동작**: `Promise<UploadPayloadResponse>` — `normalizeOptionScheduleTargetExcelUploadResponse`가 레거시 전체성공 `string[]`도 흡수. `success === true`면 `validatedUserCodeList`(레거시 `string[]` 포함 — `getOptionScheduleTargetValidatedUserCodes`)를 세트 `targetUserCodeList`로 사용. **부분 실패 시 `failRowList`+`redisKey`** → 공용 `BulkUploadResultPopup`(`useDownloadBulkFailList`)로 실패 내역 표시·다운로드.
- **`optionScheduleCode`**: 신규(staging) 세트는 채번 전이라 미전달(`eventCode` 기준 검증), 기존 세트는 정합 검증용으로 전달. server-docs `eventScheduleParticipantFileController.html` · OpenAPI required `eventCode`+`file`.
- **검증 통과 `userCode[]`(`validatedUserCodeList`) 사용처**: tabs 모드는 `getEventOptionScheduleSet` → `updateEventOptionScheduleSet` 의 `targetUserCodeList` 동봉(`useOptionSchedulePersonnelManagement.ts`); staging 모드는 후보 목록에서 매핑 후 `insertEventOptionScheduleSet` 동봉(`OptionScheduleSetModal` → `useOptionScheduleSetForm`).
- **webAdmin UI**: `OptionScheduleTargetModal` 일괄 탭 `confirmDisabled` — tabs만 `eventCode` prop 필수(`!isStaging && tab==='bulk' && !eventCode`). staging은 prop 없이 store `selectedEventCode`로 API 호출(FORM_VALIDATION_GUIDE §2.9·ARCHITECTURE §옵션일정 접수 대상자).

## OpenAPI 자동 대조 (Gateway `v3/api-docs`)

- **명령**: `fe/` 루트 `pnpm openapi` — `@repo/api` 모듈의 `apiPost` / `apiPostSys` / Blob / FormData 호출 엔드포인트와 EF Application API(OpenAPI 3.1) BIZ 경로를 기계 대조
- **산출물**: `fe/scripts/output/api-openapi-verify.md` 및 `.json`(요약·매칭 목록·필드 차이)
- **경로 표기**: 스펙 표는 `/{clientType}/v1/` 접두 없이 본문(`/event/...`, `/step/...`)만 두는 것이 정상 — **web·app이 동일 POST 경로를 `buildApiUrl` clientType으로 구분**
- **시스템 API**: `apiPostSys`(예: `/commonCode/getCommonCodeGroupedList`)는 동일 다운로드 JSON에 `/sys/v1/...` 항목이 없을 수 있음 → 런타임 Gateway·서버팀 문서와 별도 정합
- **수치**: 경로 집합은 JSON **`diff`** (`matchedCount`, `onlyFeBiz`, `onlyOpenApiBiz`), 요청 필드 요약은 **`tsFieldAnalysis`** (`okCount`, `mismatchCount`, `skippedCount`) — **항상** `api-openapi-verify.json` 이 정본(재실행 시 갱신)
- **OpenAPI-only BIZ 경로**: `pnpm openapi` 실행 후 `scripts/output/api-openapi-verify.json`의 `diff.onlyOpenApiBiz` 참조 — FE 미구현·appUser 전용·QA·batch 등. `diff.onlyFeBiz`는 FE에만 있는 경로.
- **요청 필드 비교**: `OPENAPI_FIELD_DIFF_STRICT=1` 이 아니면 (1) OpenAPI에만 있는 속성이 전부 선택적이면 무시 (2) TS 필드명 집합이 OpenAPI 속성 집합에 포함되고 교차 스칼라 종류가 맞으면 OK(`openApiSubsetWireIgnored` 등 산출물 참고) — 게이트웨이가 VO 전체를 요청 스키마로 노출할 때 생기는 과도한 `required` 노이즈 완화.
- **인터섹션 타입 분석**: `A & B`·`Omit<…> & {…}` 형태의 요청 타입도 체커 병합 프로퍼티로 펼쳐 비교한다. `TypeFlags.Intersection`이 Object 플래그가 없는 경우(`updateClient`·`updateCodeMapping`·`updateEventTransport`)도 `typeToFields`의 `ty.isIntersection()` 분기로 처리한다.
- **FE 의도 필드 화이트리스트** `FE_INTENTIONAL_REQUEST_FIELDS`(스크립트 내 데이터 맵): 서버는 수용하나 Gateway 자동생성 OpenAPI VO가 노출하지 않는 필드를 **근거 주석과 함께** 비교 전 OpenAPI 쪽 필드 목록에 동등 보강(`augmentOpenApiRequestFieldsForDiff`). 등록 항목 — `eventTransportNo`(updateEventTransport, 갱신 PK·readOnly 대비)·`serviceStatus`(updateClient, OWNER)·`targetClientNo`(미가입자 목록/엑셀 2개, OWNER cross-tenant). 근거 없는 임의 보강 금지.
- **Gateway OAS 미등록 엔드포인트** (server-docs에만 존재): `POST .../user/manage/getUserDetail` (`user-manage` 모듈 `getUserDetail`) — `userManageController.html`에 완전히 문서화됨. 요청 `{ userClientNo: number }`, 응답 `UserDetailResponseV1`. `pnpm openapi` 에서 `onlyFeBiz` 로 보고될 수 있음 → false negative. 서버 OAS 등록 누락이므로 FE 수정 불필요.
- **FE 의도 필드 — OpenAPI VO 갭** (`tsFieldAnalysis` mismatch=0): FE 코드가 정확하고 Gateway 자동생성 OpenAPI VO가 필드를 누락한 케이스. verify tool 이 TS 인터섹션을 펼쳐 실제 비교하며, 아래 필드는 `FE_INTENTIONAL_REQUEST_FIELDS` 화이트리스트로 명시 근거와 함께 정합 처리한다.
  - `/client/manage/updateClient` → `serviceStatus` — server-docs `clientManageController.html` §updateClient 요청 필드표에 명시된 정식 허용 필드(선택, OWNER 전용, 구 `updateServiceStatus` 책임 흡수). OpenAPI `ClientManageUpdateRequestV1` VO만 미노출. TS는 `UpdateClientRequest & { serviceStatus? }` 인터섹션으로 전달 — 도구가 인터섹션을 펼쳐 읽되 화이트리스트로 OpenAPI 쪽에 보강해 mismatch 0.
  - `/event/participant/getEventUnsignedParticipantList` · `.../file/downloadExcelEventUnsignedParticipantList` → `targetClientNo` — OWNER(총관리자) cross-tenant 조회 시 각 회사의 직급(OFFICE_POSITION)·직책(OFFICE_DUTY) 공통코드를 해당 회사 기준으로 파싱하려면 회사 컨텍스트가 필요해 FE가 전송(소비처 `features/event/member/unsigned/useUnsignedParticipantModal.ts`). server-docs participant 페이지·OpenAPI VO엔 의도적으로 미기재(동일 멀티테넌트 패턴이 code/event-main/orgnz/user 등 7개 컨트롤러엔 문서화). 화이트리스트로 정합 처리.
  - `representativeName: string`(updateClient) — FE required, OAS optional. FE가 더 엄격한 것이므로 wire 안전(항상 전송, 서버 수신 정상). non-strict 모드는 FE에만 있는 required 필드를 오류로 보지 않음.
  - `pageNum/pageSize/pageStart/searchList` — OAS BaseVO 상속 artifact. 수정·다운로드 API엔 불필요하므로 TS 인터페이스 미포함. non-strict 모드가 optional-only OAS 필드를 무시하므로 mismatch 미발생.

## OpenAPI codegen (타입 "검사→생성")

- **생성**: `pnpm openapi` 가 fetch+검사와 함께 `openapi-typescript`(dlx, devDep 아님)로 `packages/api/src/generated/openapi.ts` 생성 (**커밋됨** — CI Gateway 비의존). 서버 배포 후 갱신: `pnpm openapi`(fetch+검사+재생성 한 방) → `pnpm type-check`(전 Pick·가드 재검증).
- **요청 타입** = `Pick<components['schemas']['XxxRequestV1'], 키>` + `& {}` 보강 — 스칼라 리터럴은 Pick 포함+재선언(`string & union` = union), 배열 리터럴·중첩 FE DTO·searchList 는 Pick 제외+수동. 서버가 필드 리네임 시 Pick 키가 컴파일 에러.
- **응답/DTO** = FE 모양 불변(서버 응답 스키마 전 필드 optional — Pick 시 소비처 파손·`| null` 확장 불가) + `packages/api/src/types/openapi-guard.ts` 의 `ExpectTrue<KeysMatchServer<FE, Server>>` 키 정합 가드(모듈 하단 `XxxOpenApiKeyGuards` export 튜플) — 위반 키가 TS2344 메시지에 노출.
- **서버 스펙 갭** (FE 실사용 필드가 스키마에 없음): 필드 삭제 금지 — 필드 주석(`"서버 스펙 갭"`) + 가드 `Omit` 예외 + 백엔드 보완 요청. 갭은 모듈 코드에 인라인 표기 — 별도 갭 문서 없음. 위 `FE_INTENTIONAL_REQUEST_FIELDS`(pnpm openapi 화이트리스트)와 동일 갭을 codegen 쪽에선 Pick 제외/Omit 예외로 표현.
- **앱(웹·앱)에서 `generated/` 직접 import 금지** — 서버 raw 스키마(전 optional·loose string)가 새면 FE 리터럴·null 계약 소실. 경계는 항상 모듈 타입. 가이드 정본: `packages/api/README.md` §OpenAPI codegen.
- **미적용(사유)**: sys-log(/sys 게이트웨이 — BIZ OpenAPI 밖)·user-file(인덱스 시그니처)·common-code(grouped Record 유틸)·device(타입 미경유 함수).

## 모듈 카탈로그 (현재 30 BIZ 모듈)

> **개수 정본:** `packages/api/package.json` `exports`의 `./<name>` 키 **30개**(루트 `.` · `./types` 제외). `src/modules/`에는 `*.test.ts` 등 보조 파일이 있어 **파일 개수와 혼동 금지**.

| 카테고리 | 모듈 |
|----------|------|
| 인증·세션 | `auth` (login·step·session·refresh) · `mobile-auth` (SMS) · `account` (find-id·reset-pw) · `signup` · `terms` · `subscription` · `invite` |
| 사용자·구성원 | `member` (그룹/조직 회원) · `user-manage` (구성원 관리) · `user-file` (구성원 엑셀) · `mypage` |
| 회사·조직 | `client-manage` (회사 관리) · `orgnz` (조직 트리) · `hr-code` (직책·직급) |
| 행사 | `event` · `event-participant` (일괄 변경: `updateBulkParticipationStatus`·`updateBulkEventRole` — `/admin/` 접두 제거, webAdmin·appUser 공통 경로) · `event-participant-self` (참가자 본인 단체복·옵션일정 — `updateParticipantUniform`·`updateScheduleOption`, appUser) · `event-room` · `event-transport` · `event-option-schedule` · `schedule` |
| 공통코드·매핑 | `common-code` (sys 경로) · `code` · `code-mapping` |
| 알림·파일·보안 | `notification` · `common-file` · `pii-mask-unlock` |
| 시스템 로그 | `sys-log` (sys 경로 — `/sys/v1/log/insertPageView` 페이지뷰 적재) |
| appUser 전용 | `today` (앱 TODAY 홈 — `getToday` `POST .../today/getToday`, `TodayGetResponse`) · `device` (FCM 토큰 갱신 — `updateFcmToken` `POST .../users/me/devices/updateFcmToken`) |

## 파일 위치

- 에러 코드: `src/constants.ts` (한 파일에 모든 에러 코드)
- 공용 타입: `@repo/api/types` (`ServerResponse`, `ApiError`)
- 에러 유틸: `@repo/api` 루트 (`parseApiError`, `getApiErrorMessage`)
- 모듈 추가: `src/modules/<name>.ts` + `package.json exports` 1줄

