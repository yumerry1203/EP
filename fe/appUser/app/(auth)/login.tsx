import { SafeAreaView } from 'react-native-safe-area-context'

import { LoginForm } from '@/features/auth/login/ui/LoginForm'
import { useLogin } from '@/features/auth/login/useLogin'

const LoginScreen = () => {
  const { handleLogin, isSubmitting, serverError } = useLogin()

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LoginForm
        onSubmit={handleLogin}
        isSubmitting={isSubmitting}
        serverError={serverError}
      />
    </SafeAreaView>
  )
}
LoginScreen.displayName = 'LoginScreen'

export default LoginScreen
