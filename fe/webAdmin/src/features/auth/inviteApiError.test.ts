import { BIZ_ERROR_CODES } from '@repo/api'

import {
  resolveInviteGuestFlowError,
  shouldRemoveStaleInviteFromPendingList,
} from './inviteApiError'

describe('resolveInviteGuestFlowError', () => {
  it('INVITE_ALREADY_REGISTERED(31804)이면 redirect-login 을 반환한다', () => {
    const result = resolveInviteGuestFlowError({
      code: BIZ_ERROR_CODES.INVITE_ALREADY_REGISTERED,
      message: '이미 회원가입이 완료된 계정입니다.',
    })

    expect(result).toEqual({
      kind: 'redirect-login',
      message: '이미 회원가입이 완료된 계정입니다.',
    })
  })

  it('INVITE_EXPIRED(31802)는 서버 message alert 분기', () => {
    const result = resolveInviteGuestFlowError({
      code: BIZ_ERROR_CODES.INVITE_EXPIRED,
      message: '초대가 만료되었습니다.',
    })

    expect(result).toEqual({ kind: 'alert', message: '초대가 만료되었습니다.' })
  })

  it('INVITE_VERIFICATION_FAILED(31808)은 서버 message alert 분기', () => {
    const result = resolveInviteGuestFlowError({
      code: BIZ_ERROR_CODES.INVITE_VERIFICATION_FAILED,
      message: '초대 정보를 확인할 수 없습니다.',
    })

    expect(result).toEqual({ kind: 'alert', message: '초대 정보를 확인할 수 없습니다.' })
  })

  it('message 없으면 none', () => {
    expect(resolveInviteGuestFlowError({ code: 99999 })).toEqual({ kind: 'none' })
  })

  it('INVITE_ALREADY_REGISTERED(31804)도 message 없으면 none', () => {
    expect(
      resolveInviteGuestFlowError({ code: BIZ_ERROR_CODES.INVITE_ALREADY_REGISTERED }),
    ).toEqual({ kind: 'none' })
  })
})

describe('shouldRemoveStaleInviteFromPendingList', () => {
  it.each([
    BIZ_ERROR_CODES.INVITE_NOT_FOUND,
    BIZ_ERROR_CODES.INVITE_EXPIRED,
    BIZ_ERROR_CODES.INVITE_ALREADY_PROCESSED,
    BIZ_ERROR_CODES.INVITE_ALREADY_CLIENT_MEMBER,
  ])('code %i 이면 true', (code) => {
    expect(shouldRemoveStaleInviteFromPendingList(code)).toBe(true)
  })

  it('INVITE_ALREADY_REGISTERED 은 false', () => {
    expect(shouldRemoveStaleInviteFromPendingList(BIZ_ERROR_CODES.INVITE_ALREADY_REGISTERED)).toBe(
      false,
    )
  })
})
