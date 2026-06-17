import { apiPost } from '../http/api-client'

/** FCM 토큰 갱신 요청 V1 */
export interface UpdateFcmTokenRequestV1 {
  /** 신규 FCM registration token (max 512) */
  fcmToken: string
}

/**
 * 앱푸쉬 FCM 토큰 갱신.
 *
 * `POST /app/v1/users/me/devices/updateFcmToken`
 */
export const updateFcmToken = (fcmToken: string): Promise<void> =>
  apiPost('/users/me/devices/updateFcmToken', { fcmToken })
