import { type UserContextUser } from '@repo/api/auth'

/** 사용자 역할 codeId (ORGNZ_ROLE) — usePermissions 등에서 정규화 후 사용 */
export type UserRole = 'O' | 'R' | 'A' | 'U' | 'P'

/**
 * 로그인 요청
 */
export interface LoginRequest {
  email: string
  password: string
}

/**
 * 회사 선택 요청 (실서버: tempToken이 userNo 포함 → clientNo만 전송)
 */
export interface SelectClientRequest {
  clientNo: number
}

/** 초대 시 조직 권한 옵션 → `useCodeList('ROLE', true)` 직접 사용, 라벨 맵은 `useCodeList('ROLE').map` */

/**
 * 회원가입 진입 경로 (API·서버 전달용, 결과 페이지 variant와 별개)
 * - service: 서비스 신청하기 → 서버가 OWNER 부여 → 결과 화면은 owner
 * - invite: 초대 수락하기 → 서버가 초대 orgnzRole(ORGNZ_ROLE codeId) 부여 → 결과 화면은 역할에 맞게
 * 결과 페이지 URL(owner|partner|user|access)은 useSignup에서 response.userRole로 결정.
 */
export type SignupVariant = 'service' | 'invite'

/** 약관 동의 항목 (api 2026-03-10: insClient 요청 시 termsNo + version 함께 전송) */
export interface TermsAgreeItem {
  termsNo: number
  version: string
}

/**
 * 회원가입 요청 (서버 규격)
 */
export interface SignupRequest {
  // 1) 인증 키 (api InsClientRequest 필드명과 동일)
  /** 사업자 진위확인 키 (verifyBizAuth 응답) */
  bizAuthKey: string
  /** 휴대전화 인증 키 (insertSmsAuth 응답 authKey) */
  mobileAuthKey: string

  /** 클라이언트 전용: 진입 경로 (결과 화면 분기용, 서버 미전달) */
  signupVariant?: SignupVariant

  // 2) 회사 정보
  clientName: string
  /** 영문 회사명 (소문자 영문만, 1~200자) */
  clientNameEnglish: string
  representativeTelephoneNumber: string
  zipCode: string
  address: string
  addressDetail?: string

  // 3) 사용자 정보
  userName: string
  email: string
  /** 성별 (M: 남성, F: 여성) */
  gender: 'M' | 'F'
  /** 생년월일 (YYYYMMDD) */
  birthDate: string
  password: string

  // 4) 약관 동의 목록
  termsAgreeList: TermsAgreeItem[]
}

/**
 * 현재 접속 중인 회사 (getUserContext currentClient 스펙 기준)
 * - orgnzName/userRole 등 유저 정보는 User 타입에서 관리
 */
export type CurrentClient = {
  clientNo: number
  clientName: string
}

/**
 * 인증 상태
 *
 * Access Token: localStorage (shared/lib/auth/storage). Zustand persist에 넣지 않음.
 * Refresh/상태: Zustand persist → localStorage (`authPersistWebStorage`).
 */
export interface AuthState {
  user: UserContextUser | null
  refreshToken: string | null
  isAuthenticated: boolean
  /** 조직 선택 후 저장. 메인/이벤트 목록 등에서 clientNo 등으로 API 호출 시 사용 */
  currentClient: CurrentClient | null
  /** 아이디 기억하기(로그인 폼). 인증 persist 저장 위치와는 분리됨 */
  rememberMe: boolean
}

/**
 * 변환 함수들
 */

type LoginResponseLike = {
  userNo?: number
  userClientNo?: number
  userCode?: string
  email?: string
  userName?: string
  userRole?: string
}

/**
 * LoginStepResponseV1 stepData (LoginCompleteStepData) → UserContextUser 변환
 * 구조적 타입(LoginResponseLike)으로 두 타입 모두 호환.
 * getUserContext 호출 전 임시 사용자 정보 세팅 용도 (orgnzName 등은 getUserContext 후 보강됨).
 */
export const mapLoginResultToUserContext = (response: LoginResponseLike): UserContextUser => {
  return {
    userNo: response.userNo ?? 0,
    userClientNo: response.userClientNo ?? 0,
    userCode: response.userCode ?? '',
    email: response.email ?? '',
    userName: response.userName ?? '',
    userRole: mapServerUserRoleToUserRole(response.userRole),
  }
}

export const mapServerUserRoleToUserRole = (raw: string | undefined): UserRole => {
  if (!raw) return 'U'
  const key = raw.toUpperCase()
  const serverToCode: Record<string, UserRole> = {
    O: 'O',
    R: 'R',
    A: 'A',
    U: 'U',
    P: 'P',
    OWNER: 'O',
    REPRESENTATIVE_ADMIN: 'R',
    ADMIN: 'A',
    USER: 'U',
    PARTNER: 'P',
  }
  return serverToCode[key] ?? 'U'
}
