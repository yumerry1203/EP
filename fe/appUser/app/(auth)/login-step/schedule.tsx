import { isScheduleOptionStepData } from '@repo/api/auth'
import { Redirect } from 'expo-router'

import { ScheduleOptionPage } from '@/features/auth/login-step/ui/ScheduleOptionPage'
import { ENV } from '@/shared/config/env'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'

const ScheduleScreen = () => {
  const isScheduleStep = useLoginStepSnapshotStore((s) => {
    const stepData = s.snapshot?.stepData
    return stepData ? isScheduleOptionStepData(stepData) : false
  })

  if (ENV.APP_PLATFORM !== 'app' || !isScheduleStep) {
    return <Redirect href="/(auth)/login" />
  }

  return <ScheduleOptionPage />
}
ScheduleScreen.displayName = 'ScheduleScreen'

export default ScheduleScreen
