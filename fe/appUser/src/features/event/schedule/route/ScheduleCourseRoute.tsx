import { router, useLocalSearchParams } from 'expo-router'

import { CourseMapPage } from '@/entities/event/ui/CourseMapPage'
import { firstRouteParam, goBackOrTabOrigin } from '@/shared/lib/router'

/**
 * 코스 지도 라우트 본체 — events·today 미러 라우트 공유.
 *
 * - tabOrigin='events': `?from` 쿼리로 탭 복귀 fallback
 * - tabOrigin='today': 항상 `router.back()` (today stack 내 자연 pop)
 */
interface Props {
  tabOrigin: 'events' | 'today'
}

export const ScheduleCourseRoute = ({ tabOrigin }: Props) => {
  const { id, date, from } = useLocalSearchParams<{
    id: string
    date?: string
    from?: string
  }>()

  const handleBack = tabOrigin === 'today' ? () => router.back() : () => goBackOrTabOrigin(from)

  return <CourseMapPage eventId={id} date={firstRouteParam(date) ?? ''} onBack={handleBack} />
}

ScheduleCourseRoute.displayName = 'ScheduleCourseRoute'
