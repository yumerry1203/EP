import { Redirect } from 'expo-router'

import { ScheduleParticipantsInfoPage } from '@/entities/event/ui/ScheduleParticipantsInfoPage'
import { useIsOperator } from '@/entities/user/useIsOperator'
import { toHref } from '@/shared/lib/router'

/**
 * 인원 정보 라우트 본체 — events·today 미러 라우트 공유.
 *
 * 운영자 전용 — 비운영자 딥링크 진입 시 today 로 Redirect.
 * ScheduleDetailPage 에서 query param 으로 전달받은 일정 헤더 정보를
 * ScheduleParticipantsInfoPage 에 그대로 흘려준다.
 */
export const ScheduleParticipantsRoute = () => {
  const { isOperator, isPending: isUserPending } = useIsOperator()

  if (isUserPending) return null
  if (!isOperator) return <Redirect href={toHref('/(app)/today')} />

  return <ScheduleParticipantsInfoPage />
}

ScheduleParticipantsRoute.displayName = 'ScheduleParticipantsRoute'
