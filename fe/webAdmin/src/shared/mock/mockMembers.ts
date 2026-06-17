import type { MemberItem, MemberListResponse } from '@repo/api/member'

import { paginateList } from './factories/pageFactory'
import { MOCK_PEOPLE } from './mockPeoplePool'

export const getMockMemberList = (
  orgnzNo?: number,
  pageNum = 1,
  pageSize = 20
): MemberListResponse => {
  const filtered = orgnzNo
    ? MOCK_PEOPLE.filter((p) => p.orgnzNo === orgnzNo)
    : MOCK_PEOPLE

  const list: MemberItem[] = filtered.map((p, i) => ({
    userNo: p.userNo,
    userClientNo: p.userClientNo,
    userCode: p.userCode,
    userName: p.userName,
    email: p.email,
    mobileNo: p.mobileNo,
    userRole: p.userRole,
    orgnzName: p.orgnzName,
    gender: p.gender,
    officePosition: p.officePosition,
    officeDuty: p.officeDuty,
    inviteDate: '20250101',
    joinDate: p.membershipStatus === 'A' ? '20250115' : null,
    membershipStatus: p.membershipStatus,
    daysUntilExpire: p.membershipStatus === 'P' ? 7 - (i % 7) : null,
  }))

  return paginateList(list, pageNum, pageSize)
}
