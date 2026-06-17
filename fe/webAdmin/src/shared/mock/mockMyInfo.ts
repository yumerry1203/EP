import type { MyInfoResponse } from '@repo/api/mypage'

import { MOCK_CLIENT_NAME, MOCK_CLIENT_NO, MOCK_ORGS } from './constants'
import { mockUserContextResponse } from './mockUserContext'

export const mockMyInfoResponse: MyInfoResponse = {
  userName: mockUserContextResponse.currentUser.userName,
  email: mockUserContextResponse.currentUser.email,
  mobileNo: mockUserContextResponse.currentUser.mobileNo ?? '010-****-5678',
  gender: 'M',
  birthDate: '19900101',
  clientList: [
    {
      affiliationName: MOCK_CLIENT_NAME,
      orgnzName: MOCK_ORGS.dev.orgnzName,
      clientNo: MOCK_CLIENT_NO,
      orgnzNo: MOCK_ORGS.dev.orgnzNo,
      userRole: mockUserContextResponse.currentUser.userRole,
      membershipStatus: 'A',
      leaveRequestAvailable: false,
      currentClient: true,
    },
    {
      affiliationName: MOCK_CLIENT_NAME,
      orgnzName: MOCK_ORGS.ops.orgnzName,
      clientNo: MOCK_CLIENT_NO,
      orgnzNo: MOCK_ORGS.ops.orgnzNo,
      userRole: 'U',
      membershipStatus: 'A',
      leaveRequestAvailable: false,
      currentClient: false,
    },
  ],
}
