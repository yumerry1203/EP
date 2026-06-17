import { router, useLocalSearchParams } from 'expo-router'
import { useCallback } from 'react'

import { EventScheduleDetailPage } from '@/entities/event/ui/EventScheduleDetailPage'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { useUserSession } from '@/entities/user/useUserSession'
import { useUpdateScheduleUniform } from '@/features/event/schedule/useUpdateScheduleUniform'
import {
  goBackOrNavigate,
  goBackOrTabOrigin,
  isTabFromParam,
  tabOriginBackFallbackHref,
} from '@/shared/lib/router'
import { DetailHeader } from '@/shared/ui/detail-header'

/**
 * 일정 상세 라우트 본체 — events·today 미러 라우트 공유.
 *
 * - tabOrigin='events': `?from`·`?source=detail` 쿼리로 헤더 뒤로가기·tabFrom 분기
 * - tabOrigin='today': 항상 `router.back()` (today stack 내 자연 pop) + tabFrom='today' 고정
 */
interface Props {
  tabOrigin: 'events' | 'today'
}

export const ScheduleDetailRoute = ({ tabOrigin }: Props) => {
  const { id, scheduleId, from, source } = useLocalSearchParams<{
    id: string
    scheduleId: string
    from?: string
    source?: string
  }>()

  const { data: event } = useGetEventDetail(id)
  const { data: session } = useUserSession()
  const updateUniform = useUpdateScheduleUniform(id, session?.userClientNo, session?.userCode)

  const handleBack = useCallback(() => {
    if (tabOrigin === 'today') {
      router.back()
      return
    }
    if (source === 'detail') {
      goBackOrNavigate(tabOriginBackFallbackHref(from))
      return
    }
    goBackOrTabOrigin(from)
  }, [tabOrigin, source, from])

  const tabFrom = tabOrigin === 'today' ? 'today' : isTabFromParam(from) ? from : undefined

  return (
    <>
      <DetailHeader title={event?.name ?? '상세 일정'} onBack={handleBack} />
      <EventScheduleDetailPage
        eventId={id}
        scheduleId={scheduleId}
        tabFrom={tabFrom}
        onUpdateUniform={(optionNo) => {
          if (id) {
            updateUniform.mutate({ eventCode: id, optionNo })
          }
        }}
        isUpdatingUniform={updateUniform.isPending}
      />
    </>
  )
}

ScheduleDetailRoute.displayName = 'ScheduleDetailRoute'
