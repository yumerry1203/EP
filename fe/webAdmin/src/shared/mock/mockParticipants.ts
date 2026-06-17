import type {
  EventParticipantDashboardResponseV1,
  EventParticipantListDtoV1,
  EventUniformSettingResponseV1,
} from '@repo/api/event-participant'
import type { PageResponse } from '@repo/api/types'

import { MOCK_ORG_LIST } from './constants'
import { paginateList } from './factories/pageFactory'
import { MOCK_PEOPLE } from './mockPeoplePool'

const toParticipantRow = (p: (typeof MOCK_PEOPLE)[number]): EventParticipantListDtoV1 => ({
  userCode: p.userCode,
  nickname: p.nickname,
  participationStatus: p.participationStatus,
  eventRole: p.eventRole,
  orgnzName: p.orgnzName,
  userRole: p.userRole,
  officePosition: p.officePosition,
  officeDuty: p.officeDuty,
  gender: p.gender,
  uniformInfo: p.userClientNo % 3 === 0 ? '상의: L, 하의: M' : null,
  email: p.email,
  mobileNo: p.mobileNo,
  vipYn: p.vipYn,
  roomAssignmentStatus: p.userClientNo % 4 === 0 ? 'C' : p.userClientNo % 4 === 1 ? 'T' : 'N',
  passportFirstName: null,
  passportLastName: null,
  passportExpireDate: null,
  awardYn: p.awardYn,
  awardItemType: p.awardYn === 'Y' ? 'TROPHY' : null,
  awardItemName: p.awardYn === 'Y' ? '우수상' : null,
  achievementYn: 'N',
  achievementDivision: null,
  inviteDate: '20260501',
  inviteDeadlineDate: '20260520',
  lastAnswerDate: p.participationStatus !== 'W' ? '20260510' : null,
  userClientNo: p.userClientNo,
})

export const MOCK_PARTICIPANT_ROWS: EventParticipantListDtoV1[] =
  MOCK_PEOPLE.map(toParticipantRow)

export const getMockParticipantList = (
  pageNum = 1,
  pageSize = 20,
  orgnzNo?: number,
  tabType?: string
): PageResponse<EventParticipantListDtoV1> => {
  let rows = MOCK_PARTICIPANT_ROWS
  if (orgnzNo) {
    const orgName = MOCK_ORG_LIST.find((o) => o.orgnzNo === orgnzNo)?.orgnzName
    if (orgName) rows = rows.filter((r) => r.orgnzName === orgName)
  }
  if (tabType === 'VIP') rows = rows.filter((r) => r.vipYn === 'Y')
  if (tabType === 'AWARD') rows = rows.filter((r) => r.awardYn === 'Y')
  return paginateList(rows, pageNum, pageSize)
}

const countBy = (pred: (r: EventParticipantListDtoV1) => boolean) =>
  MOCK_PARTICIPANT_ROWS.filter(pred).length

export const mockParticipantDashboard: EventParticipantDashboardResponseV1 = {
  totalOperatorCount: countBy((r) => r.eventRole === 'O'),
  totalParticipantCount: countBy((r) => r.eventRole === 'P'),
  waitingOperatorCount: countBy((r) => r.eventRole === 'O' && r.participationStatus === 'W'),
  waitingParticipantCount: countBy((r) => r.eventRole === 'P' && r.participationStatus === 'W'),
  participatingOperatorCount: countBy(
    (r) => r.eventRole === 'O' && r.participationStatus === 'P'
  ),
  participatingParticipantCount: countBy(
    (r) => r.eventRole === 'P' && r.participationStatus === 'P'
  ),
  notParticipatingOperatorCount: countBy(
    (r) => r.eventRole === 'O' && r.participationStatus === 'NP'
  ),
  notParticipatingParticipantCount: countBy(
    (r) => r.eventRole === 'P' && r.participationStatus === 'NP'
  ),
  passportEnabledYn: 'N',
  awardTabVisibleYn: 'Y',
  vipTabVisibleYn: 'Y',
  tabCount: {
    award: countBy((r) => r.awardYn === 'Y'),
    vip: countBy((r) => r.vipYn === 'Y'),
  },
}

export const mockUniformSetting: EventUniformSettingResponseV1 = {
  uniformCategoryName: '2026 여름 워크샵 단체복',
  optionList: [
    { uniformOptionNo: 1, optionName: '상의 L / 하의 M' },
    { uniformOptionNo: 2, optionName: '상의 XL / 하의 L' },
    { uniformOptionNo: 3, optionName: '상의 M / 하의 S' },
  ],
  uniformDeadlineSameYn: 'Y',
  uniformInputDeadlineDate: '20260525',
}
