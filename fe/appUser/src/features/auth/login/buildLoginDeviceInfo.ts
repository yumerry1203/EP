import messaging from '@react-native-firebase/messaging'
import { type LoginDeviceInfoDto } from '@repo/api/auth'
import * as Application from 'expo-application'
import * as Device from 'expo-device'
import { Platform } from 'react-native'

import { getDeviceIdForApiBody } from '@/core/deviceId'

/** 런타임 플랫폼 → 서버 공통코드 PLATFORM (AOS/IOS). web 등은 미전송 */
const toPlatformCode = (): string | undefined => {
  if (Platform.OS === 'android') return 'AOS'
  if (Platform.OS === 'ios') return 'IOS'
  return undefined
}

/** FCM 토큰 — 권한 없음·시뮬레이터·web 등 실패 시 생략 */
const getFcmTokenSafe = async (): Promise<string | undefined> => {
  try {
    const token = await messaging().getToken()
    return token || undefined
  } catch {
    return undefined
  }
}

/** 기기 모델명 (expo-device) — iOS·Android 모두. web 등은 null → 생략 */
const getDeviceModel = (): string | undefined => Device.modelName ?? undefined

/**
 * `/login` 요청용 `LoginDeviceInfoDto` 빌드.
 * `deviceId`·`platformCode`·`appVersion`·`fcmToken`·(Android)`deviceModel` 채움.
 * 값이 없는 필드는 생략한다 (서버 optional).
 */
export const buildLoginDeviceInfo = async (): Promise<LoginDeviceInfoDto> => {
  const [deviceId, fcmToken] = await Promise.all([getDeviceIdForApiBody(), getFcmTokenSafe()])
  const platformCode = toPlatformCode()
  const deviceModel = getDeviceModel()
  const appVersion = Application.nativeApplicationVersion ?? undefined
  return {
    deviceId,
    ...(platformCode && { platformCode }),
    ...(fcmToken && { fcmToken }),
    ...(deviceModel && { deviceModel }),
    ...(appVersion && { appVersion }),
  }
}
