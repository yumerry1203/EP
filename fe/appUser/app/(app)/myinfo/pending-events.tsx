import { PendingEventListPage } from '@/features/myinfo/pending-events/ui/PendingEventListPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const PendingEventsScreen = () => {
  return (
    <>
      <DetailHeader title="대기 행사" />
      <PendingEventListPage />
    </>
  )
}

PendingEventsScreen.displayName = 'PendingEventsScreen'

export default PendingEventsScreen
