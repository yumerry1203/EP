import { router, useLocalSearchParams } from 'expo-router'

import { ScheduleDetailPage } from '@/entities/event/ui/ScheduleDetailPage'
import { goBackOrTabOrigin } from '@/shared/lib/router'
import { DetailHeader } from '@/shared/ui/detail-header'

/**
 * 일정 단건 상세 라우트 본체 — events·today 미러 라우트 공유.
 *
 * - tabOrigin='events': `?from` 쿼리로 탭 복귀 fallback
 * - tabOrigin='today': 항상 `router.back()` (today stack 내 자연 pop)
 */
interface Props {
  tabOrigin: 'events' | 'today'
}

export const ScheduleDetailItemRoute = ({ tabOrigin }: Props) => {
  const { id, scheduleId, detailId, from } = useLocalSearchParams<{
    id: string
    scheduleId: string
    detailId: string
    from?: string
  }>()

  const handleBack =
    tabOrigin === 'today' ? () => router.back() : () => goBackOrTabOrigin(from)

  return (
    <>
      <DetailHeader title="상세 일정 보기" onBack={handleBack} />
      <ScheduleDetailPage eventId={id} scheduleId={scheduleId} detailId={detailId} />
    </>
  )
}

ScheduleDetailItemRoute.displayName = 'ScheduleDetailItemRoute'
