import type { UserContextResponse } from '@repo/api/auth'

import { MOCK_CLIENT_CODE, MOCK_CLIENT_NAME, MOCK_CLIENT_NO, MOCK_ORGS } from './constants'

export const mockUserContextResponse: UserContextResponse = {
  currentUser: {
    userNo: 1001,
    userClientNo: 2001,
    userCode: 'U002001',
    email: 'admin@moggoji.kr',
    userName: 'Mock 관리자',
    gender: 'M',
    mobileNo: '01012345678',
    userRole: 'A',
    orgnzNo: MOCK_ORGS.dev.orgnzNo,
    orgnzName: MOCK_ORGS.dev.orgnzName,
    orgnzFullName: `${MOCK_CLIENT_NAME} > ${MOCK_ORGS.dev.orgnzName}`,
  },
  currentClient: {
    clientNo: MOCK_CLIENT_NO,
    clientCode: MOCK_CLIENT_CODE,
    clientName: MOCK_CLIENT_NAME,
  },
  clientList: [
    {
      clientNo: MOCK_CLIENT_NO,
      clientCode: MOCK_CLIENT_CODE,
      clientName: MOCK_CLIENT_NAME,
      current: true,
    },
  ],
}
