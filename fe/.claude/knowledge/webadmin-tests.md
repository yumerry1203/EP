# webAdmin 테스트 파일 맵 (MR 리뷰용)

> 파일별 검증 포인트 — 변경 파일의 회귀 범위를 잡을 때 참조. 목록 자체는 `src/**/*.{test,spec}.{ts,tsx}` glob 이 정본.


경로는 모두 `src/` 아래입니다. 개수·목록이 바뀌면 아래를 갱신하거나 `**/*.{test,spec}.{ts,tsx}`로 다시 glob 할 것.

| 파일 | 대상 |
|------|------|
| `app/api/authResyncFromDisk.test.ts` | 다탭 persist·메모리 RT 병합(`resync…`) |
| `app/router/guards.test.ts` | 라우트 가드 |
| `app/providers/AuthInit.test.tsx` | 다탭 AT·persist 스토리지 동기화, becameAuthenticatedViaOtherTab |
| `entities/auth/store.test.ts` | auth Zustand store |
| `entities/auth/usePermissions.test.ts` | 권한 훅 |
| `entities/auth/ui/UserCard.test.tsx` | UserCard |
| `entities/company/orgnz/orgnzMappers.test.ts` | 조직 트리 매퍼·memberCount 평면화 |
| `entities/event/eventProgressStatusCanon.test.ts` | 행사 진행 상태 codeId 정규화·BadgeVariant 매핑 |
| `entities/event/optionApplicationStatusCanon.test.ts` | 옵션일정 접수 상태(`WAITING`/`OPEN`/`CLOSED`) codeId 정규화·공통코드 라벨 병합 |
| `entities/event/room/formatRoomListGenderLabel.test.ts` | GENDER 코드 → 객실 라벨 |
| `entities/event/room/useGetEventRoomPreAssignedParticipants.test.tsx` | 사전배정 쿼리 staleTime — 동일 키 재마운트 시 refetch 억제 |
| `entities/event/useGetEventList.test.tsx` | 행사 목록 staleTime — 팝업 재마운트 refetch 억제 |
| `entities/event/selectEventPopupSearch.test.ts` | 행사 선택 팝업 검색 빌더 — searchList 변환, searchKey·searchType, truncate, targetClientNo, 날짜 |
| `entities/event/store.test.ts` | useEventSelectionStore reset·setSelectedEvent |
| `entities/event/useGetEventDetail.test.tsx` | enabled gate (null/undefined/빈문자열 skip)·queryKey 형태 |
| `entities/notification/sseForceLogout.test.ts` | SSE force-logout thin payload 파싱 |
| `features/account/useFindId.test.tsx` | 아이디 찾기 훅 |
| `features/account/useResetPassword.test.tsx` | 비밀번호 재설정 훅 |
| `features/auth/refreshAuthContext.test.ts` | 세션 동기화 |
| `features/auth/login/useLogin.test.tsx` | useLogin, applySelectClient/Switch 성공, 스위치 시 getUserContext 백오프·stepData 폴백 |
| `features/auth/login/ui/LoginForm.test.tsx` | 로그인 폼 |
| `features/auth/inviteApiError.test.ts` | 초대 `INVITE_*` UX 분기 SSOT (`resolveInviteGuestFlowError`, stale pending 제거 코드) |
| `features/auth/signup/ui/SignUpForm.test.tsx` | 회원가입 폼 — 필드 렌더·약관 전문 팝업·**필수값 미입력 시 약관만 동의해도 제출 버튼 비활성** |
| `features/client/useUpdateClientManage.test.tsx` | 회사 수정 훅 |
| `features/company/group/inviteMemberSchema.test.ts` | 구성원 초대 폼 Zod 스키마 — 필수 7개 필드 검증, 행사 권한(eventRole)은 행사(eventNo) 선택 시 `superRefine` 조건부 필수·참가자명은 선택 |
| `features/company/group/memberListUtils.test.ts` | `resolveMemberRowActions` — 재초대(P/E/IC/R/L)·초대철회·탈퇴 분기 |
| `features/company/group/invite/useGroupInviteMember.test.tsx` | 구성원 단건 초대 훅 — 페이로드 매핑·orgnzNo→context 폴백·행사 동반 시 eventRole 항상 전송·별명 미입력 시 eventNickname 빈값 전송(서버 폴백)·그룹 무효화·성공/실패·userRole 미선택 early-return |
| `features/company/group/invite/useInviteMemberFile.test.tsx` | 구성원 일괄 초대 파일 훅 — O만 `targetClientNo` 전송(양식·업로드), R/A는 미전송 |
| `features/company/group/list/useMemberListModals.test.tsx` | 구성원 초대 모달 폼 잔존 방지 — 재오픈 시 reset·성공 후 폼 비움 |
| `features/company/group/list/memberEditSchema.test.ts` | 구성원 정보 수정 Zod — 직급·직책 필수(`officePosition`/`officeDuty` min(1)) |
| `features/company/orgnz/name-edit/useOrgnzNameEdit.test.tsx` | 조직명 수정 훅 — 저장·취소·확인 alert 중복 호출 방지 |
| `features/company/hrCode/useSaveHrCode.test.tsx` | HR 코드 저장 |
| `features/event/event-list/eventListSearch.test.ts` | 전체 행사 목록 검색 빌더 — searchList 변환, searchKey·searchType, progressStatus, 날짜 |
| `features/event/event-list/form/eventCreateEditSchema.test.ts` | 행사 등록/수정 폼 Zod 스키마 (`makeEventCreateEditSchema`) 단위 테스트 |
| `features/event/member/bulk/bulkChangeDecision.test.ts` | 일괄 변경 판단 유틸 |
| `features/event/member/bulk/useBulkParticipantActions.test.tsx` | 참가자 일괄 액션 (3훅) |
| `features/event/member/uniform/uniformSettingSchema.test.ts` | 단체복 설정 Zod 스키마 — 명칭 공백·max(50자)·deadlineOption 검증 |
| `features/event/member/uniform/useInsertUniformSetting.test.tsx` | 단체복 설정 등록 |
| `features/event/member/search/useMemberSearchChecks.test.tsx` | 구성원 검색 체크박스 상태머신 — 참가상태·행사권한 전체↔개별 동기화·무효 권한 정리·reset |
| `features/event/room/auto-assign/useEventRoomAutoAssignment.test.tsx` | 자동 배정 훅 — insertEventRoomAutoAssignment·invalidate·null guard |
| `features/event/room/cancel-assign/useEventRoomCancelAssignment.test.tsx` | 배정 취소 훅 — deleteEventRoomAssignment·invalidate·success alert |
| `features/event/room/confirm-assign/useEventRoomConfirmAssignment.test.tsx` | 배정 확정 훅 — updateConfirmEventRoomAssignment·invalidate |
| `features/event/room/excel-register/useEventRoomExcelRegister.test.tsx` | 엑셀 등록 훅 — `uploadExcelEventRoom` multipart(`applyToAllStays=Y`)·invalidate·failCount 시 uploadResult 반환(UI는 `RoomInfoRegisterModal` BulkUploadResultPopup) |
| `features/event/room/excel-register/mapRoomExcelUploadResult.test.ts` | `UploadPayloadResponse` → `BulkUploadResultSummary` 매핑(`failRowList`·`redisKey`) |
| `features/event/room/filterRoomsForManualAssignment.test.ts` | 수동 배정 객실 잔여 인원 필터 |
| `features/event/room/manual-assign/useEventRoomManualAssignment.test.tsx` | 수동 배정 훅 — insertEventRoomAssignment·forceAssign·에러 alert |
| `features/event/room/participantFilter.utils.test.ts` | 객실 배정 참가자 필터 → 훅 파라미터 변환 (`mapFilterToHookParams`·`buildParticipantSearchList`) |
| `features/event/room/re-register/useEventRoomReRegister.test.tsx` | 객실 재등록 훅 — confirm·insertInitEventRoom·invalidate·onSuccess |
| `features/event/room/useEventRoomDeleteSelectedRooms.test.tsx` | 선택 객실 삭제 — OpenAPI 필드만 전송·confirm·무효화 |
| `features/event/room/RoomAssignmentWorkspaceContainer.test.tsx` | 배정 취소 분기 — 전원 미배정(N) alert.info·confirm 미오픈 / 혼합·전원 배정(T·C) confirm 오픈 |
| `features/event/room/stayDateRange.utils.test.ts` | `resolveRoomScheduleDateRange` — stay∩행사기간 날짜 범위(1박2일 체크아웃日 제외·연속 숙박·미정렬 정렬·0박) |
| `features/event/room/ui/room-assignment/NoRoomsGuide.test.tsx` | `RoomAssignmentNoRoomsGuide` — 숙박일 없음(stayNo=null) 등록 불가 안내·버튼 미노출 / 미등록 시 등록 버튼 노출 |
| `features/event/schedule/buildMergedDayRows.test.ts` | 일정+옵션세트 시각순 인터리브 정렬 |
| `features/event/schedule/scheduleListSelection.utils.test.ts` | `filterSchedules`·`collectBulkSelection`(`scheduleCodeById` id→eventScheduleCode 매핑 포함) 순수 유틸 (15 케이스) |
| `features/event/schedule/scheduleTimeRange.test.ts` | 일정·옵션 시간 4필드 Zod/API 변환 SSOT (`scheduleTimeRange.ts`) |
| `features/event/schedule/form/scheduleFormSchema.test.ts` | 일정 추가/수정 클라이언트 Zod 스키마 — 레거시 `scheduleFormValidationSchema` + `scheduleFormRhfSchema` 교차 검증(시간 4필드 cross-field, 장소 분기) |
| `features/event/schedule/form/schedulePlacePayload.utils.test.ts` | 일정 장소 payload 조립 순수 함수 — 이동/비이동·map/text 게이트·`placeInputType` 격리 (14 케이스) |
| `features/event/schedule/option-schedule/optionScheduleSetSchema.test.ts` | 옵션일정 세트 Zod 스키마 (`optionScheduleSetSchema`) |
| `features/event/schedule/option-schedule/useOptionScheduleSetForm.test.tsx` | 옵션일정 세트 폼 훅 (`useOptionScheduleSetForm`) — 공유 후 잠금·payload 분기 |
| `features/event/schedule/option-schedule/ui/popup/AddOptionScheduleModal.test.tsx` | 옵션 등록 모달 — 제목·확인'등록'·첫블록 삭제버튼 없음·정원 제한없음 토글 |
| `features/event/schedule/option-schedule/ui/popup/EditOptionScheduleItemModal.test.tsx` | 옵션 수정 모달 — 확인'저장'·첫블록 삭제버튼 있음·로딩 인디케이터 |
| `features/event/schedule/useOptionScheduleTargetStageCandidates.test.tsx` | 옵션일정 대상자 단계 후보 훅 — 후보 목록 조회·enabled 게이트 |
| `features/event/schedule/optionScheduleTargetModes.test.ts` | 옵션 접수대상 모달 3모드 behavior resolver — staging/tabs/noTabs별 데이터·confirm 비활성·확정 동작 (staging 개별·일괄(엑셀) 포함, 19 케이스) |
| `features/event/schedule/option-schedule/optionScheduleDeletePayload.test.ts` | 옵션일정 세트/아이템 삭제·취소 fat VO payload 조립 |
| `features/event/schedule/useOptionScheduleTargetManagement.test.tsx` | Target REST 훅 — candidate/registered 조회·`getEventOptionScheduleSet`→`updateEventOptionScheduleSet`(`targetUserCodeList` 동봉) 저장 |
| `features/event/schedule/scheduleParticipantUtils.test.ts` | `mergeSelectedIntoSchedule` — 좌측 선택 우측 병합·중복 제외 |
| `features/event/schedule/PersonnelManagementModal.test.tsx` | 일반 일정 참가자 등록 — confirm 시 미이동 좌측 선택 병합 후 `saveIndividual` 호출 |
| `features/event/schedule/useParticipantDualPanel.test.ts` | 이중 패널 훅 — `userCode` 행 키·초기 동기화 |
| `features/event/schedule/ParticipantDualPanelSection.test.tsx` | 공유 이중패널 — 좌/우 헤더 전체선택(onHeaderSelectionChange) 전달·미전달 동작 |
| `features/event/schedule/ParticipantInfoRow.test.tsx` | 접수 대상자 행 — 전체 대상(`isAllTarget`) 「전체」 표시·클릭 차단, 일부 대상 인원>0만 클릭 (QA 회귀 가드) |
| `features/event/schedule/ParticipantDualPanelModal.test.tsx` | 공유 모달 셸 — 닫힘 리셋 effect 가 `open` 전이에만 반응(비memo `onReset` 참조 변경에 재실행 안 함)·실제 훅+비memo handleReset 조립이 무한루프 throw 안 함 (회귀 가드) |
| `features/event/schedule/share/useScheduleShare.test.tsx` | 일정 공유 |
| `features/event/schedule/list/useScheduleListByDate.test.ts` | `mapDateGroup` — 서버 일정 그룹 매핑·헤더 `scheduleCount`(취소 제외 일반 일정 + 옵션 세트, 4 케이스) |
| `features/event/transport/form/useTransportForm.test.tsx` | useTransportForm buildPayload·insert/update·handleLoadReusable·hasReusableAirTransport(등록 모드) |
| `features/event/transport/transportFormSchema.test.ts` | 교통편 Zod 스키마 (BUS/AIR · isTransportFormSubmittable SSOT · IME/한글 항공사 검증) |
| `features/event/transport/assignment/useTransportAssignmentPanel.test.tsx` | 교통수단 배정 패널 훅 — 초기화·로컬 배정·diff 저장·37404 재배정 confirm |
| `features/event/transport/transportFormUtils.test.ts` | resolveBoardingMinutesForForm · listReusableTransportsFromSchedules (BUS/AIR 필터) |
| `features/event/eventRouteSearch.test.ts` | `eventRouteSearchSchema` — TanStack Router가 `?startDate=20260619`를 숫자로 파싱할 때 `z.coerce.string()` 변환·F5 `SearchParamError` 방어·undefined 필드 유지 |
| `features/event/eventSelectionHydration.test.ts` | 행사 선택 URL search → store (`applyEventSelectionFromSearchState`) |
| `features/event/useFreshOnRouteEnter.test.tsx` | mount 1회 removeQueries·rerender 시 재실행 방지(didMountRef guard) |
| `features/masking/maskingAuthHostStore.test.ts` | 마스킹 인증 호스트 트리거 store (request/dismiss) |
| `features/masking/useRequireMaskingAuth.test.ts` | 마운트 가드 훅 — 세션 enabled/만료/enabled prop 분기, 자동 재트리거 차단 |
| `features/mypage/useMypage.test.tsx` | 마이페이지 훅 |
| `features/notification/useNotificationActions.test.tsx` | 알림 읽음 액션 |
| `features/sms/smsTermsAgreementState.test.ts` | SMS 약관 동의 상태 |
| `shared/hooks/useAlert.test.tsx` | useAlert — alert/confirm/success/error 다이얼로그 |
| `shared/components/GooglePlaceInput.test.tsx` | GooglePlaceInput — cmdk listbox/option ARIA·Escape close·항목 클릭 onChangeValue |
| `shared/components/PlacePreviewCard.test.tsx` | PlacePreviewCard — `AdvancedMarkerElement` 사용 시 `mapId: 'DEMO_MAP_ID'` 전달 검증 |
| `shared/components/data-grid.keyboard.test.tsx` | DataGrid 키보드 탐색·선택 |
| `shared/components/data-grid.rendering.test.tsx` | DataGrid 셀 렌더 회귀 — readFormat·커스텀 cell·ellipsis·plain 빈 값 `-`·bordered·가상 경로 동일 출력·네이티브 title 툴팁 |
| `shared/components/excel-upload-field.test.tsx` | 엑셀 업로드 공통 필드 — 양식 다운로드·에러 문구·children 안내문 |
| `shared/components/date-range-picker.test.tsx` | DateRangePicker — 범위 선택·포맷 |
| `shared/components/select-box.test.tsx` | SelectBox (`combobox.tsx` 에서 import) |
| `shared/components/single-complete.test.tsx` | SingleComplete |
| `shared/components/tree-multi-select.test.tsx` | TreeMultiSelect |
| `shared/lib/auth/storage.test.ts` | 인증 저장소 |
| `shared/lib/classifySystemError.test.ts` | NETWORK_ERROR·5xx → systemErrorStore type 분류 (appUser 동일 규칙) |
| `shared/lib/dateSelectableRange.test.ts` | minDate·maxDate 포함 범위 내 선택 가능 여부 (`isDateInSelectableRange`) |
| `shared/lib/parseGooglePlaceRegion.test.ts` | Google Places `address_components` → `country`/`areaLevel1` 파싱 |
| `shared/config/query-client.system-error.test.tsx` | 프로덕션 `queryClient` + `useQuery` — QueryCache `onError` → `systemErrorStore` (`502` envelope) |
| `shared/lib/format.test.ts` | 포맷 유틸 |
| `shared/lib/auth/refreshManager.test.ts` | refresh 동시성·`runRefreshOnce` |
| `shared/lib/auth/withLock.test.ts` | Web Locks 기반 `withRefreshLock` · `withSwitchClientLock` 직렬화 |
| `shared/lib/auth/errorUiCoalesce.test.ts` | 다탭 인증 에러 UI 중복 완화 (`checkAndMarkAuthErrorUi`) |
| `shared/lib/auth/singleSessionGrace.test.ts` | 조직 전환 직후 `WEB_SINGLE_SESSION` force-logout 다탭 유예 TTL |
| `shared/lib/persistWriteSuppressor.test.ts` | persist write suppressor 팩토리 — StorageEvent ping-pong 억제 |
| `shared/lib/utils.test.ts` | cn, debounce 등 |
| `shared/lib/validation/auth.test.ts` | Zod — auth |
| `shared/lib/validation/company.test.ts` | Zod — company |
| `shared/lib/validation/primitives.test.ts` | Zod — primitives |
| `shared/ui/radio-card.test.tsx` | RadioCard — variant·disabled·키보드 |
| `shared/ui/input.test.tsx` | Input — clearable reserveClearSlot·Dialog focus trap(aria-hidden) |

#### @repo/api (Jest + node)

| 파일 | 대상 |
|------|------|
| `packages/api/src/http/client.test.ts` | 응답 인터셉터 — success:false·code≠SUCCESS·SESSION_SUPERSEDED·rate limit·JWT 공개/비공개 경로 |
| `packages/api/src/http/path-matcher.test.ts` | isMatchedPath segment 매칭 |
| `packages/api/src/http/refresh.test.ts` | refresh 토큰 큐잉, 동시 요청 처리 |
| `packages/api/src/modules/device.test.ts` | device API 모듈 |
| `packages/api/src/modules/schedule-row-normalize.test.ts` | `normalizeScheduleListRow` — 통합 일정 목록 행 보정 |
| `packages/api/src/modules/upload-response.test.ts` | 엑셀 업로드 응답 파싱 |
| `packages/api/src/modules/user-manage.test.ts` | 구성원·위임 후보 API 모듈 |

```bash
# @repo/api 단위 테스트 실행
cd packages/api
pnpm test:run
```

Jest 설정(`jest.config.cjs`)은 준비되어 있으며, `**/*.test.ts` 패턴으로 테스트를 추가할 수 있습니다.
