import { partitionClientSelectList, removeClientSelectItem } from './clientSelect'

describe('clientSelect helper', () => {
  const mockClients = [
    {
      userClientNo: 11,
      clientNo: 1,
      clientCode: 'C001',
      clientName: '테스트 회사',
      userRole: 'A',
      userRoleName: '관리자',
      orgnzName: '개발팀',
      inviteStatus: 'A',
      membershipStatus: 'A',
      userInviteNo: null,
      tokenExpireDate: null,
    },
    {
      userClientNo: 22,
      clientNo: 2,
      clientCode: 'C002',
      clientName: '다른 회사',
      userRole: 'U',
      userRoleName: '사용자',
      orgnzName: '기획팀',
      inviteStatus: 'W',
      membershipStatus: 'P',
      userInviteNo: 19906,
      tokenExpireDate: '20260601',
    },
  ] as const

  it('partitionClientSelectList는 inviteStatus 기준으로 분리한다', () => {
    const { joinedOrgs, invitedOrgs } = partitionClientSelectList([...mockClients])

    expect(joinedOrgs).toEqual([mockClients[0]])
    expect(invitedOrgs).toEqual([mockClients[1]])
  })

  it('이미 활성 구성원(membershipStatus=A)이면 inviteStatus=W 라도 가입 조직으로 분류한다', () => {
    const alreadyJoinedWithDanglingInvite = {
      userClientNo: 33,
      clientNo: 3,
      clientCode: 'C003',
      clientName: '삼성파트너스',
      userRole: 'U',
      userRoleName: '일반',
      orgnzName: '기획파트',
      inviteStatus: 'W',
      membershipStatus: 'A',
      userInviteNo: 19912,
      tokenExpireDate: '20260530',
    } as const

    const { joinedOrgs, invitedOrgs } = partitionClientSelectList([
      ...mockClients,
      alreadyJoinedWithDanglingInvite,
    ])

    expect(joinedOrgs).toEqual([mockClients[0], alreadyJoinedWithDanglingInvite])
    expect(invitedOrgs).toEqual([mockClients[1]])
  })

  it('removeClientSelectItem는 지정 항목만 제거한다', () => {
    expect(removeClientSelectItem([...mockClients], 22)).toEqual([mockClients[0]])
  })
})
