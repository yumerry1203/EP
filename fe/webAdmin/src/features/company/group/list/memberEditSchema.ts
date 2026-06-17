/**
 * 구성원 정보 수정 폼 스키마 (MemberEditPopup 전용)
 *
 * 위치: features/company/group/list/ (단일 sub-feature 전용)
 * ARCHITECTURE §4 — "단일 feature 전용이면 해당 feature에 배치"
 */
import * as z from 'zod'

/**
 * email·phone·orgnzName(조직)은 수정 불가(disabled) 필드 — 서버 데이터 표시 전용
 * (조직 변경은 별도 화면에서 수행. 모달은 표시명만 표시하고 API에는 페이지 orgnzNo 사용)
 */
export const memberEditFormSchema = z.object({
  email: z.string(),
  userName: z
    .string()
    .min(1, '이름을 입력해 주세요.')
    .min(2, '2자 이상 입력해 주세요.')
    .max(15, '15자 이내로 입력해 주세요.'),
  mobileNo: z.string(),
  gender: z.string(),
  userRole: z.string().min(1, '권한을 선택해 주세요.'),
  orgnzName: z.string(),
  officePosition: z.string().min(1, '직급을 선택해 주세요.'),
  officeDuty: z.string().min(1, '직책을 선택해 주세요.'),
})
export type MemberEditFormData = z.infer<typeof memberEditFormSchema>
