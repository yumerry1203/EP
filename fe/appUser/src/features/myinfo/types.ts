import type { BadgeVariant } from '@/shared/ui/badge'
/**
 * 내 정보 타입 (평탄화)
 */
export interface MyInfo {
  userName: string
  userEmail: string
  organizationName: string
  organizationRole: string
  organizationRoleVariant: BadgeVariant
  eventInvited: number
  eventParticipated: number
  eventAbsent: number
}

/**
 * 프로필 정보 타입
 */
export interface ProfileInfo {
  name: string
  email: string
  phone: string
  /** userContext/currentUser 성별 코드 (예: M, F) — 표시는 GENDER 공통코드 맵 사용 */
  genderCode: string
  department: string
  position: string
  role: string
  badge?: string
}

/**
 * 프로필 수정 폼 데이터 타입
 */
export interface ProfileEditForm {
  name: string
  email: string
  phone: string
  gender: 'male' | 'female'
}

/**
 * 조직 정보 타입 (조직 변경용)
 */
export interface OrganizationForChange {
  id: string
  organizationName: string
  departmentName: string
  role: string
  roleVariant: BadgeVariant
  isCurrentOrganization: boolean
}

/**
 * 조직 탈퇴용 조직 정보 타입
 */
export interface Organization {
  id: string
  organizationName: string
  departmentName: string
  role: string
  roleVariant: BadgeVariant
  isWithdrawalDisabled: boolean
}

/**
 * 탈퇴 유의사항 항목 타입
 */
export interface NoticeItem {
  number: number
  title: string
  description: string
}

/**
 * 비밀번호 변경 폼 데이터 타입
 */
export interface PasswordChangeForm {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

/**
 * 검증 결과 타입
 */
export interface ValidationResult {
  isValid: boolean | null
  message: string | null
}
