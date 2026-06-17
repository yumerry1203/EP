import { Redirect } from 'expo-router'

import { UniformPage } from '@/features/auth/login-step/ui/UniformPage'
import { ENV } from '@/shared/config/env'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
const UniformScreen = () => {
  const hasSnapshot = useLoginStepSnapshotStore((s) => !!s.snapshot)

  if (ENV.APP_PLATFORM !== 'app' || !hasSnapshot) {
    return <Redirect href="/(auth)/login" />
  }

  return <UniformPage />
}
UniformScreen.displayName = 'UniformScreen'

export default UniformScreen
