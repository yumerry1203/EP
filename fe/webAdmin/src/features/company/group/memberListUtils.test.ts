import type { MemberItem } from '@repo/api/member'

import {
  buildUserCodeSearchParam,
  calcPermissionsWidth,
  formatMembershipStatusDisplay,
  resolveMemberRowActions,
} from './memberList.utils'

const baseMember = (overrides: Partial<MemberItem>): MemberItem =>
  ({
    userClientNo: 1,
    userNo: 1,
    userCode: 'S00001',
    userName: '테스트',
    email: 'test@example.com',
    userRole: 'U',
    orgnzName: '조직',
    membershipStatus: 'A',
    inviteDate: null,
    joinDate: null,
    daysUntilExpire: null,
    ...overrides,
  }) as MemberItem

describe('buildUserCodeSearchParam', () => {
  it('숫자만 입력하면 S0 접두를 붙인다', () => {
    expect(buildUserCodeSearchParam('123')).toBe('S0123')
  })

  it('s0... 로 시작하면 대소문자를 정규화하고 S0 로 통일한다', () => {
    expect(buildUserCodeSearchParam('s0123')).toBe('S0123')
    expect(buildUserCodeSearchParam('S0ABC')).toBe('S0ABC')
  })

  it('빈 문자열(공백 포함)은 그대로 반환한다', () => {
    expect(buildUserCodeSearchParam('')).toBe('')
    expect(buildUserCodeSearchParam('   ')).toBe('')
  })

  it('숫자도 s0... 도 아닌 일반 문자열은 그대로 반환한다', () => {
    expect(buildUserCodeSearchParam('홍길동')).toBe('홍길동')
    expect(buildUserCodeSearchParam('test@example.com')).toBe('test@example.com')
  })
})

describe('formatMembershipStatusDisplay', () => {
  const labelMap: Record<string, string> = { A: '활성', P: '가입대기', L: '탈퇴완료' }

  it('활성(A) 상태는 라벨만 반환한다', () => {
    expect(formatMembershipStatusDisplay(baseMember({ membershipStatus: 'A' }), labelMap)).toBe(
      '활성'
    )
  })

  it('가입대기(P) + daysUntilExpire 있으면 D-n 표기를 붙인다', () => {
    const result = formatMembershipStatusDisplay(
      baseMember({ membershipStatus: 'P', daysUntilExpire: 5 }),
      labelMap
    )
    expect(result).toBe('가입대기 (D-5)')
  })

  it('가입대기(P) + daysUntilExpire null 이면 라벨만 반환한다', () => {
    const result = formatMembershipStatusDisplay(
      baseMember({ membershipStatus: 'P', daysUntilExpire: null }),
      labelMap
    )
    expect(result).toBe('가입대기')
  })

  it('라벨맵에 없는 상태 코드면 빈 문자열을 반환한다', () => {
    expect(
      formatMembershipStatusDisplay(baseMember({ membershipStatus: 'UNKNOWN' as 'A' }), labelMap)
    ).toBe('')
  })
})

describe('calcPermissionsWidth', () => {
  it('빈 배열이면 기본값 150을 반환한다', () => {
    expect(calcPermissionsWidth([])).toBe(150)
  })

  it('단일 버튼의 너비 = PERMISSION_BUTTON_WIDTH + 셀 패딩', () => {
    // 탈퇴(55) + gap 없음(0) + cellPadding(26) = 81
    expect(calcPermissionsWidth(['탈퇴'])).toBe(81)
  })

  it('버튼 2개: 너비합 + gap(4) + 셀 패딩(26)', () => {
    // 탈퇴(55) + 정보수정(80) + gap(4) + padding(26) = 165
    expect(calcPermissionsWidth(['탈퇴', '정보수정'])).toBe(165)
  })
})

describe('resolveMemberRowActions', () => {
  it('활성(A) 행은 탈퇴·정보수정만 노출한다', () => {
    expect(resolveMemberRowActions(baseMember({ membershipStatus: 'A' }))).toEqual([
      '탈퇴',
      '정보수정',
    ])
  })

  it('초대거절(R) 행은 재초대·정보수정을 노출한다', () => {
    expect(resolveMemberRowActions(baseMember({ membershipStatus: 'R' }))).toEqual([
      '재초대',
      '정보수정',
    ])
  })

  it('탈퇴완료(L) 행은 재초대·정보수정을 노출한다', () => {
    expect(resolveMemberRowActions(baseMember({ membershipStatus: 'L' }))).toEqual([
      '재초대',
      '정보수정',
    ])
  })

  it('가입대기(P) + inviteDate 있으면 재초대·초대철회·정보수정을 노출한다', () => {
    expect(
      resolveMemberRowActions(baseMember({ membershipStatus: 'P', inviteDate: '20260101' }))
    ).toEqual(['재초대', '초대철회', '정보수정'])
  })

  it('탈퇴신청(LR) 행은 탈퇴·탈퇴신청철회·정보수정을 노출한다', () => {
    expect(resolveMemberRowActions(baseMember({ membershipStatus: 'LR' }))).toEqual([
      '탈퇴',
      '탈퇴신청철회',
      '정보수정',
    ])
  })
})
