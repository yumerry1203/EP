import { Redirect } from 'expo-router'

import { ParticipationPage } from '@/features/auth/login-step/ui/ParticipationPage'
import { ENV } from '@/shared/config/env'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
const ParticipationScreen = () => {
  const hasSnapshot = useLoginStepSnapshotStore((s) => !!s.snapshot)

  if (ENV.APP_PLATFORM !== 'app' || !hasSnapshot) {
    return <Redirect href="/(auth)/login" />
  }

  return <ParticipationPage />
}
ParticipationScreen.displayName = 'ParticipationScreen'

export default ParticipationScreen
