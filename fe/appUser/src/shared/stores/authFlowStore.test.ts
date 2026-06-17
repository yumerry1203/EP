import type { EmailInfo } from '@repo/api/account'

import { useAuthFlowStore } from './authFlowStore'

const getStore = () => useAuthFlowStore.getState()

beforeEach(() => {
  useAuthFlowStore.setState({
    foundEmailList: [],
    resetPwAuthKey: null,
    resetPwEmail: null,
    tempToken: null,
    clientSelectList: [],
    pendingReagreeTermsList: null,
  })
})

describe('authFlowStore', () => {
  describe('initial state', () => {
    it('모든 필드가 초기값', () => {
      expect(getStore().foundEmailList).toEqual([])
      expect(getStore().resetPwAuthKey).toBeNull()
      expect(getStore().resetPwEmail).toBeNull()
      expect(getStore().tempToken).toBeNull()
      expect(getStore().clientSelectList).toEqual([])
    })
  })

  describe('foundEmailList (아이디 찾기)', () => {
    const mockEmails: EmailInfo[] = [
      { email: 'user1@test.com', regAt: '2026-01-01T00:00:00' },
      { email: 'user2@test.com', regAt: '2026-02-01T00:00:00' },
    ]

    it('setFoundEmailList로 목록을 설정한다', () => {
      getStore().setFoundEmailList(mockEmails)
      expect(getStore().foundEmailList).toEqual(mockEmails)
    })

    it('clearFoundEmailList로 빈 배열로 초기화한다', () => {
      getStore().setFoundEmailList(mockEmails)
      getStore().clearFoundEmailList()
      expect(getStore().foundEmailList).toEqual([])
    })
  })

  describe('resetPwData (비밀번호 찾기)', () => {
    it('setResetPwData로 authKey와 email을 설정한다', () => {
      getStore().setResetPwData('auth-key-123', 'user@test.com')
      expect(getStore().resetPwAuthKey).toBe('auth-key-123')
      expect(getStore().resetPwEmail).toBe('user@test.com')
    })

    it('clearResetPwData로 null로 초기화한다', () => {
      getStore().setResetPwData('auth-key-123', 'user@test.com')
      getStore().clearResetPwData()
      expect(getStore().resetPwAuthKey).toBeNull()
      expect(getStore().resetPwEmail).toBeNull()
    })
  })

  describe('clientSelect (회사 선택)', () => {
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
    ]

    it('setClientSelect로 tempToken과 목록을 설정한다', () => {
      getStore().setClientSelect('temp-token-abc', mockClients)
      expect(getStore().tempToken).toBe('temp-token-abc')
      expect(getStore().clientSelectList).toEqual(mockClients)
    })

    it('clearClientSelect로 null/빈 배열로 초기화한다', () => {
      getStore().setClientSelect('temp-token-abc', mockClients)
      getStore().clearClientSelect()
      expect(getStore().tempToken).toBeNull()
      expect(getStore().clientSelectList).toEqual([])
    })
  })

  describe('슬라이스 독립성', () => {
    it('한 슬라이스를 변경해도 다른 슬라이스에 영향이 없다', () => {
      getStore().setResetPwData('key', 'email@test.com')
      getStore().setClientSelect('token', [])

      getStore().clearResetPwData()

      // clientSelect는 그대로
      expect(getStore().tempToken).toBe('token')
      // resetPw만 초기화
      expect(getStore().resetPwAuthKey).toBeNull()
    })
  })
})
