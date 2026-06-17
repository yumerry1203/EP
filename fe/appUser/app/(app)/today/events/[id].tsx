import { router, useLocalSearchParams } from 'expo-router'

import { EventDetailPage } from '@/features/event/detail/ui/EventDetailPage'
import { DetailHeader } from '@/shared/ui/detail-header'

/**
 * 행사 상세 — today 탭 미러 라우트.
 *
 * TODAY 카드 "상세보기" 진입 시 events 탭으로 점프하지 않고 today 스택 안에 머무른다.
 * 뒤로가기는 today 스택 자연 pop(`router.back()`) → TODAY 로 복귀.
 * 내부 일정 네비게이션(`useEventDetailPage`)은 `?from=today` 로 today 스택을 유지한다.
 */
const TodayEventDetailScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>()

  return (
    <>
      <DetailHeader title="행사 상세" onBack={() => router.back()} />
      <EventDetailPage id={id} />
    </>
  )
}
TodayEventDetailScreen.displayName = 'TodayEventDetailScreen'

export default TodayEventDetailScreen
