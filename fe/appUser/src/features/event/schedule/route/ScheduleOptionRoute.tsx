import { router, useLocalSearchParams } from 'expo-router'

import { OptionSetDetailPage } from '@/entities/event/ui/OptionSetDetailPage'
import { goBackOrTabOrigin, isTabFromParam } from '@/shared/lib/router'
import { DetailHeader } from '@/shared/ui/detail-header'

/**
 * 옵션일정 단건 라우트 본체 — events·today 미러 라우트 공유.
 *
 * - tabOrigin='events': `?from` 쿼리로 탭 복귀 fallback + tabFrom={from}
 * - tabOrigin='today': 항상 `router.back()` + tabFrom='today' 고정
 */
interface Props {
  tabOrigin: 'events' | 'today'
}

export const ScheduleOptionRoute = ({ tabOrigin }: Props) => {
  const { id, scheduleId, optionScheduleNo, from } = useLocalSearchParams<{
    id: string
    scheduleId: string
    optionScheduleNo: string
    from?: string
  }>()

  const optionScheduleNoNum = Number(optionScheduleNo)
  const handleBack =
    tabOrigin === 'today' ? () => router.back() : () => goBackOrTabOrigin(from)
  const tabFrom = tabOrigin === 'today' ? 'today' : isTabFromParam(from) ? from : undefined

  return (
    <>
      <DetailHeader title="옵션일정 보기" onBack={handleBack} />
      <OptionSetDetailPage
        eventId={id}
        scheduleId={scheduleId}
        optionScheduleNo={optionScheduleNoNum}
        tabFrom={tabFrom}
      />
    </>
  )
}

ScheduleOptionRoute.displayName = 'ScheduleOptionRoute'
