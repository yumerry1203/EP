import IconCalendarPending from '@assets/images/common/icon_calendar_pending.svg'
import { useCodeList } from '@repo/common-code'
import { router } from 'expo-router'
import * as React from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent, View } from 'react-native'

import type { Event } from '@/entities/event/types'
import { EventCard } from '@/entities/event/ui/EventCard'
import { useDesignScale } from '@/shared/lib/design-scale'
import { toHref } from '@/shared/lib/router'
import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'
interface Props {
  events: Event[]
  /** eventCode → 각 행사 firstEventDday — 서버 정본 2026-06: 행사 단위 D-day (카드별 배지) */
  ddayByEventCode?: Record<string, string | null | undefined>
}

/** 피그마: 카드 고정 288px + 간격 24px */
const CARD_WIDTH = 288
/** 좌우 카드 축소 비율 (가운데 = 1.0) */
const INACTIVE_SCALE = 0.88

/**
 * TODAY — UPCOMING: 예정된 행사 가로 스와이프 카드 (피그마 F6)
 *
 * - heading: 캐릭터 아이콘 + "기대되는 행사가 다가오고 있어요"
 * - D-day 뱃지: green pill
 * - 카드 너비 288px 고정, 가운데 카드 scale 1.0 / 좌우 INACTIVE_SCALE
 * - snap 효과 + 페이지네이션 dot (2개 이상일 때)
 */
export const UpcomingEventList = ({ events, ddayByEventCode }: Props) => {
  const scrollX = useRef(new Animated.Value(0)).current
  const [activeIndex, setActiveIndex] = useState(0)
  const { sw } = useDesignScale()
  const { map: progressLabelMap } = useCodeList('EVENT_PROGRESS_STATUS')

  // TODAY 탭에서 연 화면은 today 스택의 미러 라우트로 push 한다.
  // → 상세/일정에서 뒤로가기 시 TODAY 로 복귀(events 탭으로 점프 안 함),
  //   일정 내 교통(`/(app)/today/transport`)도 같은 today 스택이라 back 이 일정으로 복귀.
  // 상세는 `?from=today` 로 진입해 내부 일정 네비게이션도 today 스택을 유지(eventStackBasePath).
  const handleDetailPress = useCallback((eventId: string) => {
    router.push(toHref(`/(app)/today/events/${eventId}?from=today`))
  }, [])

  const handleSchedulePress = useCallback((eventId: string) => {
    router.push(toHref(`/(app)/today/events/${eventId}/schedule/all`))
  }, [])

  /**
   * EventCard 가 React.memo 되어 있어 inline arrow 를 prop 으로 전달하면
   * 매 렌더마다 새 함수 ref 가 만들어져 memo 가 깨진다.
   * events 가 변할 때만 재계산되는 stable 핸들러 맵을 만들어 prop 으로 전달.
   */
  const eventHandlers = useMemo(() => {
    const map = new Map<string, { onDetail: () => void; onSchedule: () => void }>()
    for (const event of events) {
      map.set(event.id, {
        onDetail: () => handleDetailPress(event.id),
        onSchedule: () => handleSchedulePress(event.id),
      })
    }
    return map
  }, [events, handleDetailPress, handleSchedulePress])

  const handleMomentumScrollEnd = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x
    setActiveIndex(Math.round(x / CARD_WIDTH))
  }, [])

  return (
    <View className="mt-8">
      {/* 헤딩 + 캐릭터 아이콘 */}
      <View className="relative pl-3">
        <Text variant="m-2" className="text-foreground">
          기대되는{' '}
          <Text variant="m-2" className="text-primary">
            행사
          </Text>
          가
        </Text>
        <Text variant="m-2" className="text-foreground">
          다가오고 있어요
        </Text>
        <View style={{ position: 'absolute', top: sw(12), right: sw(20) }}>
          <IconCalendarPending width={sw(96)} height={sw(96)} />
        </View>
      </View>

      {/* 카드 슬라이더 */}
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH}
        snapToAlignment="start"
        decelerationRate="fast"
        style={{ overflow: 'visible', marginTop: sw(24) }}
        contentContainerStyle={{
          paddingHorizontal: sw(12),
        }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: true,
        })}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      >
        {events.map((event, idx) => {
          const scale = scrollX.interpolate({
            inputRange: [(idx - 1) * CARD_WIDTH, idx * CARD_WIDTH, (idx + 1) * CARD_WIDTH],
            outputRange: [INACTIVE_SCALE, 1, INACTIVE_SCALE],
            extrapolate: 'clamp',
          })

          return (
            <Animated.View
              key={event.id}
              style={{
                width: sw(CARD_WIDTH),
                transform: [{ scale }],
              }}
            >
              <EventCard
                event={event}
                progressLabelMap={progressLabelMap}
                // 서버 정본 2026-06: firstEventDday 가 행사 단위 → 각 카드는 자기 행사 D-day 표시.
                ddayText={ddayByEventCode?.[event.id] ?? undefined}
                onDetailPress={eventHandlers.get(event.id)?.onDetail}
                onSchedulePress={eventHandlers.get(event.id)?.onSchedule}
              />
            </Animated.View>
          )
        })}
      </Animated.ScrollView>

      {/* 페이지네이션 dot — 2개 이상일 때만 표시 */}
      {events.length > 1 && (
        <View className="flex-row justify-center" style={{ gap: sw(6), marginTop: sw(16) }}>
          {events.map((event, i) => (
            <View
              key={event.id}
              className={cn(
                'rounded-full',
                i === activeIndex ? 'bg-point-navy' : 'bg-disabled-foreground2'
              )}
              style={{ width: sw(8), height: sw(8) }}
            />
          ))}
        </View>
      )}
    </View>
  )
}

UpcomingEventList.displayName = 'UpcomingEventList'
