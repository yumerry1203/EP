import type { UserRoleCode } from '@repo/api/auth'
import type { EventRole, ParticipationStatusCode } from '@repo/api/event-participant'
import type { MembershipStatus } from '@repo/api/member'

import { MOCK_ORG_LIST, MOCK_ORGS } from './constants'

export interface MockPerson {
  userNo: number
  userClientNo: number
  userCode: string
  userName: string
  nickname: string
  email: string
  mobileNo: string
  gender: 'M' | 'F'
  userRole: UserRoleCode
  orgnzNo: number
  orgnzName: string
  officePosition: string
  officeDuty: string
  membershipStatus: MembershipStatus
  eventRole: EventRole
  participationStatus: ParticipationStatusCode
  vipYn: 'Y' | 'N'
  awardYn: 'Y' | 'N'
}

const SURNAMES = [
  '김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권',
]
const GIVEN_M = [
  '민준', '서준', '도윤', '예준', '시우', '하준', '주원', '지호', '준서', '건우',
  '현우', '우진', '선우', '연우', '지훈', '승현', '태양', '재원', '성민', '동현',
]
const GIVEN_F = [
  '서연', '서윤', '지우', '서현', '민서', '하은', '윤서', '지민', '채원', '수아',
  '지유', '예은', '다은', '소율', '하린', '유나', '나연', '수빈', '가은', '혜진',
]

const POSITIONS = ['STAFF', 'SENIOR', 'LEAD', 'MANAGER', 'DIRECTOR']
const POSITION_LABELS: Record<string, string> = {
  STAFF: '사원',
  SENIOR: '대리',
  LEAD: '과장',
  MANAGER: '차장',
  DIRECTOR: '부장',
}
const DUTIES = ['MEMBER', 'TEAM_LEAD', 'PART_HEAD']
const DUTY_LABELS: Record<string, string> = {
  MEMBER: '팀원',
  TEAM_LEAD: '팀장',
  PART_HEAD: '파트장',
}

const buildPerson = (index: number): MockPerson => {
  const org = MOCK_ORG_LIST[index % MOCK_ORG_LIST.length]
  const isMale = index % 3 !== 0
  const given = isMale ? GIVEN_M[index % GIVEN_M.length] : GIVEN_F[index % GIVEN_F.length]
  const surname = SURNAMES[index % SURNAMES.length]
  const userName = `${surname}${given}`
  const userNo = 1001 + index
  const userClientNo = 2001 + index
  const pos = POSITIONS[index % POSITIONS.length]
  const duty = DUTIES[index % DUTIES.length]
  const isOperator = index % 8 === 0

  return {
    userNo,
    userClientNo,
    userCode: `U${String(userClientNo).padStart(6, '0')}`,
    userName,
    nickname: userName,
    email: `user${userClientNo}@moggoji.kr`,
    mobileNo: `010-${String(2000 + (index % 8000)).slice(0, 4)}-${String(1000 + index).slice(-4)}`,
    gender: isMale ? 'M' : 'F',
    userRole: index % 12 === 0 ? 'P' : 'U',
    orgnzNo: org.orgnzNo,
    orgnzName: org.orgnzName,
    officePosition: pos,
    officeDuty: duty,
    membershipStatus: index % 20 === 0 ? 'P' : 'A',
    eventRole: isOperator ? 'O' : 'P',
    participationStatus: (['W', 'P', 'P', 'P', 'NP', 'L'] as ParticipationStatusCode[])[
      index % 6
    ],
    vipYn: index % 15 === 0 ? 'Y' : 'N',
    awardYn: index % 25 === 0 ? 'Y' : 'N',
  }
}

/** 60명 — 참가자·구성원·조직원 mock 공용 풀 */
export const MOCK_PEOPLE: MockPerson[] = Array.from({ length: 60 }, (_, i) => buildPerson(i))

export const getPositionLabel = (code: string): string => POSITION_LABELS[code] ?? code
export const getDutyLabel = (code: string): string => DUTY_LABELS[code] ?? code

export const getPeopleByOrgnzNo = (orgnzNo: number): MockPerson[] =>
  MOCK_PEOPLE.filter((p) => p.orgnzNo === orgnzNo)

export { MOCK_ORGS }
