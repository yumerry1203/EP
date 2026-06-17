import { createFileRoute } from '@tanstack/react-router'

import { EventListContent } from '@/features/event/event-list/EventListContent'

/**
 * 전체 행사 조회 페이지
 * FSD: routes는 레이아웃·조합만 담당. 비즈니스 로직은 features/event/event-list/ui/EventListContent에 위임
 */
const EventListPage = () => {
  return <EventListContent />
}

EventListPage.displayName = 'EventListPage'

export const Route = createFileRoute('/_authenticated/event/list')({
  component: EventListPage,
})
