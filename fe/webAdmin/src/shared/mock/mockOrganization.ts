import type {
  OrgnzDetailResponse,
  OrgnzListItem,
  OrgnzListResponse,
  OrgnzMemberItem,
  OrgnzMembersResponse,
  OrgnzTreeNode,
  OrgnzTreeResponse,
} from '@repo/api/orgnz'

import { MOCK_CLIENT_CODE, MOCK_CLIENT_NAME, MOCK_CLIENT_NO, MOCK_ORG_LIST } from './constants'
import { paginateList } from './factories/pageFactory'
import { MOCK_PEOPLE } from './mockPeoplePool'

export const mockOrgnzTreeNodes: OrgnzTreeNode[] = MOCK_ORG_LIST.map((org, i) => ({
  orgnzNo: org.orgnzNo,
  orgnzCode: org.orgnzCode,
  orgnzName: org.orgnzName,
  orgnzLevel: 1,
  parentOrgnzNo: undefined,
  memberCount: MOCK_PEOPLE.filter((p) => p.orgnzNo === org.orgnzNo).length,
  children: i === 0
    ? [
        {
          orgnzNo: 311,
          orgnzCode: 'ORG-DEV-FE',
          orgnzName: '프론트엔드',
          orgnzLevel: 2,
          parentOrgnzNo: org.orgnzNo,
          memberCount: 8,
        },
        {
          orgnzNo: 312,
          orgnzCode: 'ORG-DEV-BE',
          orgnzName: '백엔드',
          orgnzLevel: 2,
          parentOrgnzNo: org.orgnzNo,
          memberCount: 10,
        },
      ]
    : undefined,
}))

export const mockOrgnzTreePage: OrgnzTreeResponse = paginateList(mockOrgnzTreeNodes, 1, 100)

export const mockOrgnzListItems: OrgnzListItem[] = MOCK_ORG_LIST.map((org, i) => ({
  orgnzNo: org.orgnzNo,
  clientNo: MOCK_CLIENT_NO,
  clientCode: MOCK_CLIENT_CODE,
  clientName: MOCK_CLIENT_NAME,
  orgnzCode: org.orgnzCode,
  orgnzName: org.orgnzName,
  representativeInfo: `${MOCK_PEOPLE[i * 8]?.userName ?? 'Mock 관리자'}(${MOCK_PEOPLE[i * 8]?.email ?? 'admin@moggoji.kr'})`,
  memberCount: MOCK_PEOPLE.filter((p) => p.orgnzNo === org.orgnzNo).length,
  orgnzRegDate: '20240115',
  serviceStatus: 'A',
  serviceStartDate: '20240115',
  orgnzLevel: 1,
  sortOrder: i + 1,
}))

export const mockOrgnzListPage: OrgnzListResponse = paginateList(mockOrgnzListItems, 1, 20)

export const getMockOrgnzDetail = (orgnzNo?: number): OrgnzDetailResponse => {
  const org = MOCK_ORG_LIST.find((o) => o.orgnzNo === orgnzNo) ?? MOCK_ORG_LIST[0]
  return {
    orgnzNo: org.orgnzNo,
    orgnzCode: org.orgnzCode,
    orgnzName: org.orgnzName,
    clientName: MOCK_CLIENT_NAME,
    serviceStatus: 'A',
    orgnzRegDate: '20240115',
    serviceStartDate: '20240115',
    serviceEndDate: '-',
  }
}

export const getMockOrgnzMembers = (
  orgnzNo?: number,
  pageNum = 1,
  pageSize = 20
): OrgnzMembersResponse => {
  const filtered = orgnzNo
    ? MOCK_PEOPLE.filter((p) => p.orgnzNo === orgnzNo)
    : MOCK_PEOPLE
  const list: OrgnzMemberItem[] = filtered.map((p) => ({
    userNo: p.userNo,
    userClientNo: p.userClientNo,
    userCode: p.userCode,
    userName: p.userName,
    officePosition: p.officePosition,
    officeDuty: p.officeDuty,
  }))
  return paginateList(list, pageNum, pageSize)
}
