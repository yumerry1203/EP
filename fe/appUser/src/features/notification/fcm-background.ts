import messaging from '@react-native-firebase/messaging'

/**
 * FCM background / killed 메시지 핸들러 — 모듈 레벨 등록.
 *
 * RN Firebase 공식 요구사항: 컴포넌트 외부에서 1회 등록해야 함.
 * `app/_layout.tsx` 에서 side-effect import 로 본 파일을 로드해 등록 트리거.
 *
 * @todo 백엔드 푸시 페이로드 스펙 확정 후 알림 상태 동기화 · 로컬 알림 표시 등 추가
 */
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  // FCM 토큰·페이로드는 민감 정보. dev 빌드에서만 콘솔에 출력.
  if (__DEV__) console.info('[FCM] background', remoteMessage)
})
