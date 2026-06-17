import messaging from '@react-native-firebase/messaging'
import { useEffect } from 'react'

/**
 * FCM foreground 메시지 구독 훅.
 *
 * - 앱이 foreground 상태일 때 푸시 메시지 수신 시 호출됨
 * - cleanup 에서 구독 해제
 *
 * @todo 백엔드 푸시 페이로드 스펙 확정 후 in-app 알림함 갱신 · deep link 라우팅 · 토스트 표시 등 추가
 */
export const useFcmMessages = () => {
  useEffect(() => {
    const unsubscribe = messaging().onMessage((remoteMessage) => {
      // FCM 페이로드는 민감 정보. dev 빌드에서만 콘솔에 출력.
      if (__DEV__) console.info('[FCM] foreground', remoteMessage)
    })

    return () => unsubscribe()
  }, [])
}
