import { useCallback } from 'react'
import { View } from 'react-native'

import { AppList } from '@/shared/components/app-list'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'
/**
 * NOTE: getMyPendingEventList API 제거 상태. 목록 데이터가 연결되면 mutation은 `useEventInviteResponse`를 여기서 다시 마운트한다.
 */
interface PendingEventItem {
  eventCode: string
  eventTitle: string
  startDate?: string | null
  endDate?: string | null
  eventRole?: string | null
  eventLocation?: string | null
}

interface PendingEventCardProps {
  item: PendingEventItem
  onAccept: (eventCode: string) => void
  onReject: (eventCode: string) => void
  isAccepting: boolean
  isRejecting: boolean
}

const PendingEventCard = ({
  item,
  onAccept,
  onReject,
  isAccepting,
  isRejecting,
}: PendingEventCardProps) => {
  const dateText = [item.startDate, item.endDate].filter(Boolean).join(' ~ ')

  return (
    <View className="gap-3 rounded-xl bg-background p-5">
      <View className="flex-row items-center gap-2">
        <Text variant="m-6" className="flex-1 text-foreground" numberOfLines={1}>
          {item.eventTitle}
        </Text>
        {item.eventRole ? <Badge variant="primary-light">{item.eventRole}</Badge> : null}
      </View>

      {dateText ? (
        <Text variant="m-11" className="text-gray-2">
          {dateText}
        </Text>
      ) : null}

      {item.eventLocation ? (
        <Text variant="m-11" className="text-gray-2">
          {item.eventLocation}
        </Text>
      ) : null}

      <View className="mt-1 flex-row gap-2">
        <Button
          variant="common"
          size="default"
          className={cn('flex-1')}
          onPress={() => onReject(item.eventCode)}
          loading={isRejecting}
          disabled={isAccepting}
        >
          거절
        </Button>
        <Button
          variant="default"
          size="default"
          className={cn('flex-1')}
          onPress={() => onAccept(item.eventCode)}
          loading={isAccepting}
          disabled={isRejecting}
        >
          수락
        </Button>
      </View>
    </View>
  )
}

PendingEventCard.displayName = 'PendingEventCard'

export const PendingEventListPage = () => {
  const pendingEvents: PendingEventItem[] = []
  const isLoading = false

  // TODO: API 연동 시 useEventInviteResponse(features/myinfo)에서 받은 mutate 핸들러를 주입.
  //       deps 배열은 [onAccept, onReject, isAccepting, isRejecting] 으로 갱신 필요 (stale closure 방지).
  const renderItem = useCallback(
    ({ item }: { item: PendingEventItem }) => (
      <PendingEventCard
        item={item}
        onAccept={() => undefined}
        onReject={() => undefined}
        isAccepting={false}
        isRejecting={false}
      />
    ),
    []
  )

  return (
    <AppList
      data={pendingEvents}
      renderItem={renderItem}
      keyExtractor={(item) => item.eventCode}
      isLoading={isLoading}
      emptyComponent={
        <View className="items-center py-20">
          <Text variant="m-9" className="text-gray-1">
            서비스 준비 중입니다.
          </Text>
        </View>
      }
      skeletonItemHeight={140}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 24, gap: 12 }}
    />
  )
}

PendingEventListPage.displayName = 'PendingEventListPage'
