import { useCodeList } from '@repo/common-code'
import { router } from 'expo-router'
import * as React from 'react'
import { useCallback } from 'react'
import { View } from 'react-native'

import type { Event } from '@/entities/event/types'
import { EventCard } from '@/entities/event/ui/EventCard'
import { toHref } from '@/shared/lib/router'
interface Props {
  events: Event[]
}

/**
 * TODAY — ONGOING_MULTI: 진행중인 행사가 여러 개일 때 카드 목록
 *
 * 피그마: 카드 목록만 표시 (헤딩·캐릭터 없음)
 * 카드 클릭 시 행사 상세·일정 상세로 이동
 */
export const TodayEventList = ({ events }: Props) => {
  const { map: progressLabelMap } = useCodeList('EVENT_PROGRESS_STATUS')

  // 행사 카드 → 행사 상세는 events 탭에서 보는 게 의미상 자연스러움.
  // (TodaySchedule 단일 진행 행사에서의 직접 진입만 today stack 미러를 사용한다.)
  const handleDetailPress = useCallback((eventId: string) => {
    router.push(toHref(`/(app)/events/${eventId}`))
  }, [])

  const handleSchedulePress = useCallback((eventId: string) => {
    router.push(toHref(`/(app)/events/${eventId}/schedule/all`))
  }, [])

  return (
    <View className="mt-8 gap-4">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          progressLabelMap={progressLabelMap}
          onDetailPress={() => handleDetailPress(event.id)}
          onSchedulePress={() => handleSchedulePress(event.id)}
        />
      ))}
    </View>
  )
}

TodayEventList.displayName = 'TodayEventList'
