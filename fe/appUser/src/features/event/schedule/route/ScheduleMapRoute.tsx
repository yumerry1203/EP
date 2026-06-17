import { router, useLocalSearchParams } from 'expo-router'

import { ScheduleMapStaticPage } from '@/entities/event/ui/ScheduleMapStaticPage'
// v2/v3: 인터랙티브 지도. import { ScheduleMapPage } from '@/entities/event/ui/ScheduleMapPage'
import { goBackOrNavigate, tabOriginBackFallbackHref } from '@/shared/lib/router'

/**
 * 일정 단건 지도 라우트 본체 — events·today 미러 라우트 공유.
 *
 * - tabOrigin='events': `?from` 쿼리 기반 fallback 으로 goBackOrNavigate
 * - tabOrigin='today': 항상 `router.back()` (today stack 내 자연 pop)
 */
interface Props {
  tabOrigin: 'events' | 'today'
}

export const ScheduleMapRoute = ({ tabOrigin }: Props) => {
  const { id, scheduleId, detailId, from } = useLocalSearchParams<{
    id: string
    scheduleId: string
    detailId: string
    from?: string
  }>()

  const handleBack =
    tabOrigin === 'today'
      ? () => router.back()
      : () => goBackOrNavigate(tabOriginBackFallbackHref(from))

  // v1: 정적 Google 지도 이미지(Figma APP_HOME_020102_P). 인터랙티브 지도는 v2/v3 에서 복원.
  //   return (
  //     <ScheduleMapPage eventId={id} scheduleId={scheduleId} detailId={detailId} onBack={handleBack} />
  //   )
  return (
    <ScheduleMapStaticPage
      eventId={id}
      scheduleId={scheduleId}
      detailId={detailId}
      onBack={handleBack}
    />
  )
}

ScheduleMapRoute.displayName = 'ScheduleMapRoute'
