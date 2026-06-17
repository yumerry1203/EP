import messaging, { AuthorizationStatus } from '@react-native-firebase/messaging'

export const requestPushPermission = async (): Promise<boolean> => {
  try {
    const permissionStatus = await messaging().requestPermission()
    return (
      permissionStatus === AuthorizationStatus.AUTHORIZED ||
      permissionStatus === AuthorizationStatus.PROVISIONAL ||
      permissionStatus === AuthorizationStatus.EPHEMERAL
    )
  } catch (error) {
    if (__DEV__) console.warn('[FCM] permission error', error)
    return false
  }
}
