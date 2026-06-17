import { EventListPage } from '@/features/event/list/ui/EventListPage'
import { TabHeader } from '@/shared/ui/tab-header'
const EventsScreen = () => (
  <>
    <TabHeader title="행사" />
    <EventListPage />
  </>
)
EventsScreen.displayName = 'EventsScreen'

export default EventsScreen
