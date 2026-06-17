import { Stack } from 'expo-router'

/**
 * 로그인 직후 Step 3~5 (앱 클라이언트 전용 라우트 그룹)
 */
const LoginStepLayout = () => (
  <Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="participation" />
    <Stack.Screen name="uniform" />
    <Stack.Screen name="schedule" />
  </Stack>
)

LoginStepLayout.displayName = 'LoginStepLayout'

export default LoginStepLayout
