/**
 * API 응답 코드
 * code가 1이면 성공, 그 외는 에러
 */
export const API_RESPONSE_CODES = {
  SUCCESS: 1,
} as const

/**
 * JWT / 인증 에러 코드
 * - JWT_ERROR: 11001~11999 (api 11xxx 영역 = 토큰 만료/변조/미설정 등)
 * - UNAUTHORIZED: 92001 (권한 없음, 별도 처리)
 *
 * 두 클라이언트(webAdmin/appUser) 공통 기준:
 *   isJwtError = code >= JWT_ERROR.MIN && code <= JWT_ERROR.MAX
 */
export const AUTH_ERROR_CODES = {
  JWT_ERROR: { MIN: 11001, MAX: 11999 },
  UNAUTHORIZED: 92001,
} as const

/**
 * 요청/파라미터 에러 코드 (api 91xxx)
 * - INVALID_REQUEST: 91001 (잘못된 JSON 형식)
 * - INVALID_PARAMETER: 91002 (필수 파라미터 누락 또는 잘못된 값)
 * - VALIDATION_FAILED: 91003 (@Valid 검증 실패)
 * - REQUIRED_FIELD_MISSING: 91004 (필수 필드 미입력)
 */
export const REQUEST_ERROR_CODES = {
  INVALID_REQUEST: 91001,
  INVALID_PARAMETER: 91002,
  VALIDATION_FAILED: 91003,
  REQUIRED_FIELD_MISSING: 91004,
} as const

/**
 * 인가 에러 코드 (api 92xxx)
 * - UNAUTHORIZED(92001)는 AUTH_ERROR_CODES.UNAUTHORIZED와 동일 → 그쪽 사용
 */
export const AUTHZ_ERROR_CODES = {
  ACCESS_DENIED: 92002,
} as const

/**
 * 비즈니스 로직 에러 코드
 * code 분기가 필요한 에러만 정의 (서버 message는 getApiErrorMessage로 표시)
 */
export const BIZ_ERROR_CODES = {
  // ── Gateway (13xxx) ───────────────────────────────────────────────────────
  /** 요청 과다 — 레이트리밋(getUserContext 등). 프론트 재시도 백오프 판별용 */
  TOO_MANY_REQUESTS: 13005,

  LOGIN_FAILED: 31001,
  NO_CLIENT_ASSIGNED: 31005,
  /** 동일 회사로 전환 시도 (이미 선택된 회사) */
  SAME_CLIENT_SWITCH: 31006,
  /** 인증 해제 실패 */
  USER_AUTH_REVOCATION_FAILED: 31022,

  // ── Refresh Token 에러 (세션/refresh 엔드포인트) ──────────────────────────
  /** RT 만료 → 재로그인 필요 */
  REFRESH_TOKEN_EXPIRED: 31014,
  /** RT 유효하지 않음(변조 등) → 재로그인 필요 */
  REFRESH_TOKEN_INVALID: 31015,
  /** RT 재사용 감지 — Race Condition 또는 탈취 공격. 해당 사용자의 모든 토큰 무효화 → 재로그인 필요 */
  REFRESH_TOKEN_REUSE_DETECTED: 31016,
  /** App: 다른 기기에서 이미 로그인 중 (409). forceLogin=true 재시도로 강제 세션 교체 가능 */
  DEVICE_CONFLICT: 31017,
  /** App: RT의 deviceId와 현재 기기 불일치 → 재로그인 필요 */
  DEVICE_MISMATCH: 31018,
  /** App: 30일 이상 미사용 자동 로그아웃 */
  REFRESH_TOKEN_INACTIVE: 31019,
  // ── 휴대전화 인증 (314XX) ──────────────────────────────────────────────────
  /** insertSmsAuth(FI) — name 미입력 */
  SMS_AUTH_NAME_EMPTY: 31401,
  /** 아이디/비밀번호 찾기 — 일치 계정 없음 (범용) */
  ACCOUNT_NOT_FOUND: 31402,
  /** insertSmsAuth(FI) — name+phoneNumber 일치 계정 없음 */
  ACCOUNT_NOT_FOUND_BY_NAME: 31403,
  /** insertSmsAuth(FP) — email+phoneNumber 일치 계정 없음 */
  ACCOUNT_NOT_FOUND_BY_EMAIL: 31404,
  /** insertSmsAuth(FP) — email 미입력 */
  SMS_AUTH_EMAIL_EMPTY: 31405,
  /** 휴대전화번호 미입력 */
  PHONE_NUMBER_EMPTY: 31201,
  TERMS_VERSION_MISMATCH: 31703,

  // ── 권한 위임 (32XXX) ────────────────────────────────────────────────────
  /** 위임 대상이 관리자가 아님 */
  USER_DELEGATE_TARGET_NOT_ADMIN: 32014,
  /** 자기 자신에게 위임 불가 */
  USER_DELEGATE_SELF_NOT_ALLOWED: 32015,
  /** 소유자가 아님 */
  USER_NOT_OWNER: 32016,
  /** 해당 회사 소속이 아님 */
  USER_NOT_IN_CLIENT: 32017,

  // ── 회원가입 (311XX) ─────────────────────────────────────────────────────
  /** 이메일 중복 (기존 사용자 비밀번호 불일치 또는 race) */
  EMAIL_DUPLICATED: 31104,
  /** 사업자등록번호 중복 */
  BUSINESS_DUPLICATED: 31106,

  // ── 초대 (318XX) ─────────────────────────────────────────────────────────
  /** 초대 미존재 또는 비활성 */
  INVITE_NOT_FOUND: 31801,
  /** 초대 토큰 만료 (token_expire_date < 오늘) */
  INVITE_EXPIRED: 31802,
  /** 본인 이메일과 초대 이메일 불일치 (updateAcceptInvite) */
  INVITE_EMAIL_NOT_MATCH: 31803,
  /** 이미 가입된 계정 — 로그인 후 updateAcceptInvite 경로 안내 (getInviteInfo·insertSignup 공통) */
  INVITE_ALREADY_REGISTERED: 31804,
  /** 이미 해당 회사 소속 (updateAcceptInvite) */
  INVITE_ALREADY_CLIENT_MEMBER: 31805,
  /** 이미 수락/거절된 초대 */
  INVITE_ALREADY_PROCESSED: 31806,
  /** 회사 미존재·초대 미존재·사용완료·비활성 — enumeration 방어 단일 응답 */
  INVITE_VERIFICATION_FAILED: 31808,

  // ── 공통코드 (33XXX) ────────────────────────────────────────────────────
  /** 유효하지 않은 공통코드 값 (getEventList 등에서 잘못된 코드 전달 시) */
  CODE_NOT_FOUND: 33003,

  // ── 회사 (34XXX) ────────────────────────────────────────────────────────
  /** 회사 정보 미존재 */
  CLIENT_NOT_FOUND: 34001,
  /** 회사 접근 권한 없음 */
  CLIENT_ACCESS_DENIED: 34002,
  /** 회사 수정 권한 없음 (OWNER/REPRESENTATIVE_ADMIN/ADMIN 외) */
  CLIENT_MODIFY_DENIED: 34003,
  /** 현재 서비스 상태와 동일 */
  SERVICE_STATUS_SAME: 34004,
  /** 활성 행사가 존재하여 이용종료 불가 */
  SERVICE_STATUS_HAS_ACTIVE_EVENT: 34005,
  /** 이용대기(W) 회귀 불가 — 단방향 전이 차단 */
  SERVICE_STATUS_WAITING_REGRESSION_FORBIDDEN: 34006,
  /** 허용되지 않은 이용상태 값 (A/T 외 임의값) */
  SERVICE_STATUS_INVALID: 34007,

  // ── PII 마스킹 해제 (36XXX / 38XXX) ───────────────────────────────────────
  /** USER 역할은 PII 마스킹 해제 불가 */
  USER_ROLE_NOT_ALLOWED: 36002,
  /** 재초대 불가 — 대상 status 부적격 (updateReinviteUser) */
  USER_REINVITE_NOT_ALLOWED: 36009,
  /** 초대 철회 불가 — 대상 status ≠ P (updateCancelInvite) */
  USER_INVITE_CANCEL_NOT_ALLOWED: 36010,
  /** 1시간당 5회 해제 요청 초과 */
  PII_MASK_UNLOCK_RATE_LIMITED: 38002,
  /** PII 마스킹 해제 grant가 없거나 만료됨 (refresh 시) */
  PII_MASK_UNLOCK_NOT_GRANTED: 38003,

  // ── 행사 (370XX) ──────────────────────────────────────────────────────────
  /** 행사를 찾을 수 없음 */
  EVENT_NOT_FOUND: 37001,
  /** 행사 접수 마감일이 지나 처리할 수 없음 */
  EVENT_REGISTRATION_DEADLINE_PASSED: 37019,

  // ── 참가자 (371XX) ──────────────────────────────────────────────────────
  /** 이미 행사에 등록된 참가자 */
  PARTICIPANT_ALREADY_REGISTERED: 37105,
  /** 이미 대기 중인 초대가 있음 */
  INVITE_ALREADY_PENDING: 37106,
  /** 해당 회사의 사용자를 찾을 수 없음 */
  USER_NOT_FOUND_IN_CLIENT: 37107,
  /** 운영자는 초대 경로로 등록할 수 없음 */
  OPERATOR_INVITE_NOT_ALLOWED: 37110,
  /** 행사 참가자 검증 실패 */
  INVALID_PARTICIPANT: 37113,
  /** 운영자/불참 전이 규약 위반 */
  OPERATOR_STATE_TRANSITION_NOT_ALLOWED: 37114,
  /** 마감 후 미선택(W)→참석(P) 외 전이 차단 (409) */
  ATTENDANCE_TRANSITION_LOCKED: 37115,
  /** 마감 후 기존 선택자 단체복 변경 차단 (409) */
  UNIFORM_EXISTING_SELECTION_LOCKED: 37116,
  /** 동일 행사 내에 이미 같은 이름의 참가자가 존재 */
  NICKNAME_DUPLICATED: 37117,

  // ── Step 참가 응답: 단체복·옵션일정 선택 (3715X) ───────────────────────────
  // 백엔드 ResponseCode 와 동일 번호·의미 (LoginServiceV1 Step4/Step5 throw)
  /** 유효하지 않은 참가 상태 */
  EVENT_PARTICIPATION_INVALID_STATUS: 37150,
  /** 단체복 입력 마감일이 지남 (Step4) */
  UNIFORM_DEADLINE_EXPIRED: 37151,
  /** 유효하지 않은 단체복 옵션 (Step4) */
  UNIFORM_OPTION_NOT_FOUND: 37152,
  /** 옵션일정을 찾을 수 없음 (Step5) */
  OPTION_SCHEDULE_NOT_FOUND: 37153,
  /** 옵션일정 접수 마감일이 지남 (Step5) */
  OPTION_SCHEDULE_DEADLINE_EXPIRED: 37154,
  /** 옵션일정 접수 대상이 아님 (Step5) */
  OPTION_SCHEDULE_NOT_TARGET: 37155,
  /** 선택한 옵션일정의 정원이 마감됨 (Step5 · APP_INV_03 case 03) */
  OPTION_SCHEDULE_FULL: 37156,
  /** 취소된 옵션일정은 선택 불가 (Step5) */
  OPTION_SCHEDULE_CANCELLED: 37157,

  // ── 객실 (373XX) ──────────────────────────────────────────────────────────
  /** 존재하지 않는 숙박일(eventRoomStayNo) */
  EVENT_ROOM_STAY_NOT_FOUND: 37301,
  /** stay 소속이 아니거나 미존재 객실 포함 */
  EVENT_ROOM_NOT_FOUND: 37302,

  // ── 교통수단 배정 (374XX) ─────────────────────────────────────────────────
  EVENT_TRANSPORT_NOT_FOUND: 37401,
  EVENT_TRANSPORT_CAPACITY_EXCEEDED: 37402,
  EVENT_TRANSPORT_ALREADY_ASSIGNED: 37403,        // 배정 인원 있어 삭제 불가
  EVENT_TRANSPORT_REASSIGN_CONFIRM_REQUIRED: 37404, // forceReassign=true 로 재요청
  EVENT_TRANSPORT_TYPE_CHANGE_NOT_ALLOWED: 37405,
  EVENT_TRANSPORT_DEADLINE_AFTER_DEPARTURE: 37406,
  EVENT_TRANSPORT_PARTICIPANT_NOT_ELIGIBLE: 37407,

  // ── 사용자/구성원 (50XXX) ─────────────────────────────────────────────────
  /** 이메일 중복 */
  USER_EMAIL_DUPLICATED: 50002,
  /** 휴대전화번호 형식 오류 */
  MOBILE_NO_INVALID: 50003,
  /** 사용자를 찾을 수 없음 */
  USER_NOT_FOUND: 50011,
  /** 탈퇴 미요청 상태에서 탈퇴 처리 불가 */
  USER_LEAVE_NOT_REQUESTED: 50021,
  // ── 조직 (60XXX) ─────────────────────────────────────────────────────────
  /** 조직을 찾을 수 없음 */
  ORGNZ_NOT_FOUND: 60001,
  /** 조직명 중복 */
  ORGNZ_NAME_DUPLICATED: 60004,
  /** 구성원이 있는 조직은 삭제 불가 */
  ORGNZ_HAS_MEMBERS: 60010,

  // ── 옵션일정 타깃 엑셀 (371XX) ──────────────────────────────────────────────
  /** 옵션일정 접수대상자 엑셀 행 검증 실패 — 메시지에 행번호·userCode·사유 포함 (2026-06-02) */
  OPTION_SCHEDULE_TARGET_EXCEL_VALIDATION_FAILED: 37185,
} as const
