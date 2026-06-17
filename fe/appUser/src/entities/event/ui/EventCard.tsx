import IconLocation from '@assets/images/icons/icon_location.svg'
import IconTime from '@assets/images/icons/icon_time.svg'
import * as React from 'react'
import { View } from 'react-native'

import type { Event } from '@/entities/event/types'
import { shadows } from '@/shared/config/theme'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

/** codeId → badge variant (디자인 매핑) — 라벨은 progressLabelMap 에서 가져온다 */
const EVENT_STATUS_BADGE_VARIANT: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
  C: 'disabled',
  X: 'disabled',
}

const EventInfoRow = ({
  icon,
  value,
}: {
  icon: 'time' | 'location'
  value: string
}) => (
  <View className="flex-row items-center gap-2">
    {icon === 'time' ? (
      <IconTime width={16} height={16} />
    ) : (
      <IconLocation width={16} height={16} />
    )}
    <Text variant="m-8" className="text-gray-3">{value}</Text>
  </View>
)

export interface EventCardProps {
  event: Event
  onDetailPress?: () => void
  onSchedulePress?: () => void
  ddayText?: string
  /** EVENT_PROGRESS_STATUS codeId → codeName 맵 (`useCodeList` map) */
  progressLabelMap?: Record<string, string>
}

export const EventCard = React.memo(({ event, onDetailPress, onSchedulePress, ddayText, progressLabelMap }: EventCardProps) => {
  const badgeVariant = EVENT_STATUS_BADGE_VARIANT[event.status]
  const badgeLabel = progressLabelMap?.[event.status] ?? ''

  return (
    <View className="p-6 border border-line rounded-card bg-background" style={shadows.card}>
      {ddayText && !badgeVariant && (
        <Badge variant="primary" className="mb-2 self-start">
          {ddayText}
        </Badge>
      )}
      {badgeVariant && (
        <Badge variant={badgeVariant} className="mb-2 self-start">
          {badgeLabel}
        </Badge>
      )}
      <Text variant="m-4" className="mb-2" numberOfLines={2}>
        {event.name}
      </Text>
      <View className="gap-1">
        <EventInfoRow icon="time" value={event.schedule} />
        <EventInfoRow icon="location" value={event.location} />
      </View>
      {!badgeVariant && (
        <View className="flex-row gap-2 mt-4">
          <Button
            variant="muted"
            className="flex-1"
            onPress={onDetailPress}
          >
            상세보기
          </Button>
          <Button
            variant="muted"
            className="flex-1"
            onPress={onSchedulePress}
          >
            일정보기
          </Button>
        </View>
      )}
    </View>
  )
})
EventCard.displayName = 'EventCard'
