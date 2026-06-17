import IconEventEmpty from '@assets/images/icons/icon_event_empty.svg'
import IconLocation from '@assets/images/icons/icon_location.svg'
import IconTime from '@assets/images/icons/icon_time.svg'
import { useCodeList } from '@repo/common-code'
import { useRouter } from 'expo-router'
import * as React from 'react'
import { ActivityIndicator, View } from 'react-native'

import { EVENT_SCHEDULE_ROUTE_SEGMENT } from '@/entities/event/scheduleRoute'
import { type EventListTabValue, useEventListPage } from '@/features/event/list/useEventListPage'
import type { Event } from '@/features/event/types'
import { AppList } from '@/shared/components/app-list'
import { shadows } from '@/shared/config/theme'
import { toHref } from '@/shared/lib/router'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Text } from '@/shared/ui/text'

// ---------------------------------------------------------------------------
// 상수
// ---------------------------------------------------------------------------

/** codeId → badge variant (디자인 매핑) — 라벨은 progressLabelMap 에서 가져온다 */
const EVENT_STATUS_BADGE_VARIANT: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
  C: 'disabled',
  X: 'disabled',
}

// ---------------------------------------------------------------------------
// 서브 컴포넌트
// ---------------------------------------------------------------------------

const EventInfoRow = ({ icon, value }: { icon: 'time' | 'location'; value: string }) => (
  <View className="flex-row items-center gap-2">
    {icon === 'time' ? (
      <IconTime width={16} height={16} />
    ) : (
      <IconLocation width={16} height={16} />
    )}
    <Text variant="m-8" className="text-gray-3">
      {value}
    </Text>
  </View>
)
EventInfoRow.displayName = 'EventInfoRow'

const EventListItem = React.memo(
  ({ event, progressLabelMap }: { event: Event; progressLabelMap: Record<string, string> }) => {
    const badgeVariant = EVENT_STATUS_BADGE_VARIANT[event.status]
    const badgeLabel = progressLabelMap[event.status] ?? ''
    const router = useRouter()

    const handleDetailPress = React.useCallback(() => {
      router.push(toHref(`/(app)/events/${event.id}`))
    }, [event.id, router])

    const handleSchedulePress = React.useCallback(() => {
      router.push(toHref(`/(app)/events/${event.id}/schedule/${EVENT_SCHEDULE_ROUTE_SEGMENT}`))
    }, [event.id, router])

    return (
      <View className="rounded-card border border-line bg-background p-6" style={shadows.card}>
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
          <View className="mt-4 flex-row gap-2">
            <Button variant="muted" className="flex-1" onPress={handleDetailPress}>
              상세보기
            </Button>
            {event.isScheduleShared && (
              <Button variant="muted" className="flex-1" onPress={handleSchedulePress}>
                일정보기
              </Button>
            )}
          </View>
        )}
      </View>
    )
  }
)
EventListItem.displayName = 'EventListItem'

// ---------------------------------------------------------------------------
// EventListPage
// ---------------------------------------------------------------------------

const EVENT_LIST_CONTENT_STYLE = {
  paddingHorizontal: 24,
  paddingTop: 24,
  paddingBottom: 32,
} as const

const EventListEmpty = () => (
  <View className="items-center justify-center py-6 gap-6">
    <IconEventEmpty width={72} height={72} />
    <Text variant="m-8" className="text-gray-2">조회된 행사 내역이 없습니다.</Text>
  </View>
)
EventListEmpty.displayName = 'EventListEmpty'

const ListFooterLoading = () => (
  <View className="items-center justify-center py-5">
    <ActivityIndicator />
  </View>
)
ListFooterLoading.displayName = 'ListFooterLoading'

export const EventListPage = () => {
  const [listTab, setListTab] = React.useState<EventListTabValue>('started')
  const { map: progressLabelMap } = useCodeList('EVENT_PROGRESS_STATUS')

  const {
    preparedEvents,
    inProgressEvents,
    endedEvents,
    isLoadingPrepared,
    isLoadingInProgress,
    isLoadingEnded,
    fetchNextPrepared,
    hasNextPrepared,
    isFetchingNextPrepared,
    fetchNextInProgress,
    hasNextInProgress,
    isFetchingNextInProgress,
    fetchNextEnded,
    hasNextEnded,
    isFetchingNextEnded,
  } = useEventListPage(listTab)

  const renderItem = React.useCallback(
    ({ item }: { item: Event }) => (
      <EventListItem event={item} progressLabelMap={progressLabelMap} />
    ),
    [progressLabelMap]
  )
  const keyExtractor = React.useCallback((item: Event) => item.id, [])

  const ItemSeparator = React.useCallback(() => <View className="h-4" />, [])

  const onEndReachedStarted = React.useCallback(() => {
    if (hasNextPrepared && !isFetchingNextPrepared) void fetchNextPrepared()
  }, [fetchNextPrepared, hasNextPrepared, isFetchingNextPrepared])

  const onEndReachedInProgress = React.useCallback(() => {
    if (hasNextInProgress && !isFetchingNextInProgress) void fetchNextInProgress()
  }, [fetchNextInProgress, hasNextInProgress, isFetchingNextInProgress])

  const onEndReachedEnded = React.useCallback(() => {
    if (hasNextEnded && !isFetchingNextEnded) void fetchNextEnded()
  }, [fetchNextEnded, hasNextEnded, isFetchingNextEnded])

  const footerStarted = React.useMemo(
    () => (isFetchingNextPrepared ? ListFooterLoading : undefined),
    [isFetchingNextPrepared]
  )
  const footerInProgress = React.useMemo(
    () => (isFetchingNextInProgress ? ListFooterLoading : undefined),
    [isFetchingNextInProgress]
  )
  const footerEnded = React.useMemo(
    () => (isFetchingNextEnded ? ListFooterLoading : undefined),
    [isFetchingNextEnded]
  )

  return (
    <View className="flex-1 bg-background">
      <Tabs
        value={listTab}
        onValueChange={(v) => setListTab(v as EventListTabValue)}
        className="flex-1"
      >
        {/* 탭 헤더 */}
        <TabsList className="bg-background">
          <TabsTrigger value="started">준비중</TabsTrigger>
          <TabsTrigger value="inProgress">진행 중</TabsTrigger>
          <TabsTrigger value="end">종료 · 취소</TabsTrigger>
        </TabsList>

        <View className="flex-1">
          <TabsContent value="started" className="flex-1">
            <AppList
              data={preparedEvents}
              renderItem={renderItem}
              keyExtractor={keyExtractor}
              ItemSeparatorComponent={ItemSeparator}
              isLoading={isLoadingPrepared}
              skeletonItemHeight={120}
              contentContainerStyle={EVENT_LIST_CONTENT_STYLE}
              showsVerticalScrollIndicator={false}
              onEndReached={onEndReachedStarted}
              onEndReachedThreshold={0.35}
              ListFooterComponent={footerStarted}
              emptyComponent={<EventListEmpty />}
            />
          </TabsContent>

          <TabsContent value="inProgress" className="flex-1">
            <AppList
              data={inProgressEvents}
              renderItem={renderItem}
              keyExtractor={keyExtractor}
              ItemSeparatorComponent={ItemSeparator}
              isLoading={isLoadingInProgress}
              skeletonItemHeight={120}
              contentContainerStyle={EVENT_LIST_CONTENT_STYLE}
              showsVerticalScrollIndicator={false}
              onEndReached={onEndReachedInProgress}
              onEndReachedThreshold={0.35}
              ListFooterComponent={footerInProgress}
              emptyComponent={<EventListEmpty />}
            />
          </TabsContent>

          <TabsContent value="end" className="flex-1">
            <AppList
              data={endedEvents}
              renderItem={renderItem}
              keyExtractor={keyExtractor}
              ItemSeparatorComponent={ItemSeparator}
              isLoading={isLoadingEnded}
              skeletonItemHeight={120}
              contentContainerStyle={EVENT_LIST_CONTENT_STYLE}
              showsVerticalScrollIndicator={false}
              onEndReached={onEndReachedEnded}
              onEndReachedThreshold={0.35}
              ListFooterComponent={footerEnded}
              emptyComponent={<EventListEmpty />}
            />
          </TabsContent>
        </View>
      </Tabs>
    </View>
  )
}

EventListPage.displayName = 'EventListPage'
