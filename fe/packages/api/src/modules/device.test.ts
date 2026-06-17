/**
 * device 모듈 — updateFcmToken 엔드포인트 정합성 테스트
 *
 * ⚠️ 경로 핀 고정: 설계문서 §6.3 은 `.../devices/fcm-token`(kebab) 으로 표기돼 있으나 stale.
 * 컨트롤러 + 라이브 OpenAPI 정본은 `.../devices/updateFcmToken`.
 * 이 테스트는 stale 경로로의 회귀를 차단한다. (user-manage.test.ts 와 동일 취지)
 */
import { apiPost } from '../http/api-client'

import { updateFcmToken } from './device'

jest.mock('../http/api-client', () => ({
  apiPost: jest.fn(() => Promise.resolve()),
}))

const apiPostMock = apiPost as jest.MockedFunction<typeof apiPost>

describe('updateFcmToken', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('정본 엔드포인트(updateFcmToken)로 fcmToken 을 전송한다', async () => {
    await updateFcmToken('fcm-token-abc')

    expect(apiPostMock).toHaveBeenCalledTimes(1)
    expect(apiPostMock).toHaveBeenCalledWith('/users/me/devices/updateFcmToken', {
      fcmToken: 'fcm-token-abc',
    })
  })

  it('stale 경로(fcm-token kebab)로 호출하지 않는다', async () => {
    await updateFcmToken('t')

    const calledUrl = apiPostMock.mock.calls[0][0]
    expect(calledUrl).not.toContain('fcm-token')
  })
})
