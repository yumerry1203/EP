# API-ready 인벤토리 — `@repo/api` 계약 有 · FE 소비처 無

> **기준**: `scripts/output/.cache-openapi.json`(OpenAPI) + `../server-docs/docs-api/biz/`** 양축 대조. 무소비 export 중 **서버 계약은 실재**(OpenAPI 등재 + server-docs 문서화)하는데 FE 소비처가 0 — *틀려서가 아니라 화면/액션이 아직 없어서*. **삭제 금지** — 화면 작업 시 그대로 소비.
> **유지자**: 코드 1:1 대조 후 Claude 갱신. 소비처가 생기면 해당 줄 삭제.
> codegen 가드가 살아있어 서버 계약 변경 시 컴파일 에러로 잡힘. `getEventOptionScheduleParticipantSummary`는 소비처 1(미배선 아님) — 목록에서 제외.

## A. 도메인 화면 자체 미구축 — **신규 화면 필요** (`webAdmin/src/features`에 폴더·라우트 없음)

> 사이드바에 메뉴 항목조차 없음. 시스템/회사 설정 영역에 신규 화면을 만들어야 소비됨.

### 코드 관리 (`@repo/api/code` · `commonCodeController.html`)

**붙어야 할 곳**: 신규 **「공통코드 관리」 관리자 화면** — `features/code/` + 사이드바 시스템관리 라우트. 코드그룹 목록·CRUD + 코드 항목 CRUD.


| 함수                                                                       | 엔드포인트                                        | 화면 액션          |
| ------------------------------------------------------------------------ | -------------------------------------------- | -------------- |
| `getCodeManagementList`                                                  | `/code/getCodeManagementList`                | 코드그룹 목록 그리드    |
| `getCodeManagement`                                                      | `/code/getCodeManagement`                    | 코드그룹 상세        |
| `getCodeList`                                                            | `/code/getCodeList`                          | 그룹 내 코드 항목 목록  |
| `insertCodeManagement` / `updateCodeManagement` / `deleteCodeManagement` | `/code/{insert,update,delete}CodeManagement` | 코드그룹 등록·수정·삭제  |
| `insertCode` / `updateCode` / `deleteCode`                               | `/code/{insert,update,delete}Code`           | 코드 항목 등록·수정·삭제 |


### 코드 매핑 (`@repo/api/code-mapping` · `codeMappingController.html`)

**붙어야 할 곳**: 위 코드관리와 같은 시스템관리 영역의 **「코드 매핑」 탭/화면** — `features/code-mapping/`. 코드↔코드 매핑 목록·CRUD + 일괄 삭제.


| 함수                                                              | 엔드포인트                                             | 화면 액션       |
| --------------------------------------------------------------- | ------------------------------------------------- | ----------- |
| `getCodeMapping` / `getCodeMappingList`                         | `/code-mapping/getCodeMapping{,List}`             | 매핑 상세·목록    |
| `insertCodeMapping` / `updateCodeMapping` / `deleteCodeMapping` | `/code-mapping/{insert,update,delete}CodeMapping` | 매핑 등록·수정·삭제 |
| `deleteBulkCodeMapping`                                         | `/code-mapping/deleteBulkCodeMapping`             | 매핑 선택 일괄 삭제 |


### 구독 (`@repo/api/subscription` · `subscriptionController.html`)

**붙어야 할 곳**: 신규 **「구독/요금제」 화면** — `features/subscription/` 또는 회사 설정 영역(`/company/subscription`). 현재 회사 구독 상태 + 가입 가능 플랜 목록.


| 함수                        | 엔드포인트                                   | 화면 액션          |
| ------------------------- | --------------------------------------- | -------------- |
| `getClientSubscription`   | `/subscription/getClientSubscription`   | 현재 회사 구독 상태 카드 |
| `getSubscriptionPlanList` | `/subscription/getSubscriptionPlanList` | 가입 가능 플랜 목록    |
| `getSubscriptionPlan`     | `/subscription/getSubscriptionPlan`     | 플랜 단건 상세       |


## B. 서버 계약 有 · FE 미배선 — **전부 0-소비처 재검증 완료** (화면은 있음)

> **도메인**: `getCheckReagree`(⚠️cross-app) 제외 **전부 webAdmin(관리자)** — event-* 모듈 소비처가 압도적으로 webAdmin(예: event-room 31:1). A(코드·구독)도 webAdmin.
> **왜 안 쓰는데 플로우가 되나**: 각 미배선마다 **이미 배선된 대체**가 있음(아래 표). E2E가 통과하는 건 핵심 CRUD가 그 대체로 다 돌기 때문. 두 부류 — (가)잉여변형(안 붙여도 됨) / (나)미구현 부가기능(만들면 소비).

> ⚠️ **주의 (2026-06-14, 리드 지적)**: 아래 B-1을 "잉여(안 붙여도 됨)"로 본 건 **코드 대 코드 분석**일 뿐 — "대체가 있다"가 "기획대로다"를 뜻하지 않는다. 리드는 이를 **기획 대비 빼먹음/축소구현**으로 본다. `registry/unit-registry.yaml`의 기획(planning) Figma 노드 상당수가 `TODO`라 repo에서 기획 대조가 불가 — **기획서(Figma planning fileKey/노드) 확보 후 `/unit-audit`로 화면별 기획↔코드 정밀 대조 필요**. 그 전까지 B-1/B-2 구분은 잠정.

### B-1. (가) 코드상 대체 존재 — 단, 기획 대비 갭/축소구현 여부 미확정 (기획 대조 보류)


| 미배선                                   | 엔드포인트                                                               | 이미 배선된 동치 대체                                          |
| ------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------- |
| `insertInitBulkEventRoom`             | `/event/room/insertInitBulkEventRoom`                               | `insertInitEventRoom` (단건)                            |
| `deleteBulkEventRoomAssignment`       | `/event/room/deleteBulkEventRoomAssignment`                         | `deleteEventRoomAssignment` (단건)                      |
| `getEventTransport`                   | `/event/transport/getEventTransport`                                | `getEventTransportScheduleList`·`AssignmentList` (목록) |
| `cancelInvite`                        | `/event/participant/cancelInvite`                                   | `updateCancelInvite` (user-manage) — 행사 구성원 취소는 이쪽    |
| `getEventScheduleParticipantSummary`  | `/event/schedule/participant/getEventScheduleParticipantSummary`    | `...RegisteredList`·`CandidateList` — 요약을 목록 데이터로 렌더  |
| `getEventOptionScheduleTargetSummary` | `/event/option-schedule/target/getEventOptionScheduleTargetSummary` | `...TargetRegisteredList`·`CandidateList` — 동상        |


### B-2. (나) 미구현 부가기능 — 화면/버튼 자체가 없음 (**만들면 소비**)


| 미배선                                 | 엔드포인트                                                       | 만들 곳 (붙어야 할 위치)                                                        |
| ----------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| `downloadExcelEventParticipantList` | `/event/participant/file/downloadExcelEventParticipantList` | 참가자 관리(`MemberManage.tsx`) "전체 참가자 목록 다운로드" 버튼 — 현재 다운로드는 초대템플릿·미가입목록만 |
| `updateEventParticipantDetail`      | `/event/participant/updateEventParticipantDetail`           | 참가자 **개별 상세 수정** 모달 — 현재 일괄 ops만 (행별 편집 화면 없음)                         |
| `uploadExcelEventParticipantInfo`   | `/event/participant/file/uploadExcelEventParticipantInfo`   | 참가자 **정보 일괄 수정** 업로드 — 현재 업로드는 초대 추가(`...Invite`)만                     |
| `getEventEditPreview`               | `/event/getEventEditPreview`                                | 행사 편집 폼 "변경 프리뷰" 위젯 — 현재 `getEvent`→폼→`updateEvent`로만 동작               |


### B-3. cross-app


| 미배선                  | 엔드포인트                    | 비고                                                                                                                                        |
| -------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `getCheckReagree` ⚠️ | `/terms/getCheckReagree` | **webAdmin 전용 아님** — terms 모듈 webAdmin·appUser 공유, 재동의 플로우 양쪽 존재. 둘 다 로그인 응답 `termsReagreeRequired` 플래그로 게이트 → 이 단독 호출 불필요할 수 있음 (양쪽 미사용) |


## 부가 메모 (서버 제약 — 미배선 아님)

- **옵션 대상 저장은 전용 엔드포인트 없음**: `getEventOptionScheduleSet` → `updateEventOptionScheduleSet`(`targetUserCodeList` 폴드) GET→UPDATE 패턴. 서버에 `PATCH /target` 없음이 원인(코드에 stale-window 주석). FE 결함 아님.

