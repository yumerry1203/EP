import { useLocalSearchParams } from 'expo-router'

import { EventDetailPage } from '@/features/event/detail/ui/EventDetailPage'
import { goBackOrTabOrigin } from '@/shared/lib/router'
import { DetailHeader } from '@/shared/ui/detail-header'
const EventDetailScreen = () => {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>()

  return (
    <>
      <DetailHeader
        title="행사 상세"
        onBack={() => goBackOrTabOrigin(from)}
      />
      <EventDetailPage id={id} />
    </>
  )
}
EventDetailScreen.displayName = 'EventDetailScreen'

export default EventDetailScreen
