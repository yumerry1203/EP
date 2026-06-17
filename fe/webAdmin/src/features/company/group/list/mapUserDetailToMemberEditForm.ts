import type { UserDetailResponse } from '@repo/api/user-manage'

import { formatPhone } from '@/shared/lib/format'

import type { MemberEditFormData } from './memberEditSchema'

/** getUserDetail 응답 → MemberEditPopup 폼 값 (CompanyForm initialData 매핑과 동일 역할) */
export const mapUserDetailToMemberEditForm = (detail: UserDetailResponse): MemberEditFormData => ({
  email: detail.email,
  userName: detail.userName,
  mobileNo: formatPhone.format(detail.mobileNo ?? ''),
  gender: detail.gender ?? '',
  userRole: detail.userRole,
  orgnzName: detail.orgnzName ?? '',
  officePosition: detail.officePosition ?? '',
  officeDuty: detail.officeDuty ?? '',
})
