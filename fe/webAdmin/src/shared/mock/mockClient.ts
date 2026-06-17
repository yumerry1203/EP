import type { Client, GetClientListResponse } from '@repo/api/client-manage'

import {
  MOCK_CLIENT_CODE,
  MOCK_CLIENT_NAME,
  MOCK_CLIENT_NO,
} from './constants'
import { mockUserContextResponse } from './mockUserContext'
import { paginateList } from './factories/pageFactory'

export const mockClientDetail: Client = {
  clientNo: MOCK_CLIENT_NO,
  clientCode: MOCK_CLIENT_CODE,
  clientType: 'C',
  bizRegNo: '1234567890',
  clientName: MOCK_CLIENT_NAME,
  clientNameEnglish: 'moggoji',
  representativeName: mockUserContextResponse.currentUser.userName,
  clientStartDate: '20240101',
  representativeTelephoneNumber: '0212345678',
  zipCode: '06234',
  address: '서울특별시 강남구 테헤란로',
  addressDetail: 'Mock 타워 10층',
  serviceStatus: 'A',
  serviceStartDate: '20240101',
  regAt: '2024.01.01',
  regUserNo: 1,
  modAt: '2025.12.01',
  modUserNo: 1,
}

export const mockClientListPage: GetClientListResponse = {
  ...paginateList([mockClientDetail], 1, 20),
}
