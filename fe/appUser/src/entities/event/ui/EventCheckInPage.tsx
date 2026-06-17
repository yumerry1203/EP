import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { ScheduleItem } from '@/entities/event/types'
import { EventCheckInPageSkeleton } from '@/entities/event/ui/EventCheckInPageSkeleton'
import type { CheckInParticipant } from '@/entities/event/useEventCheckIn'
import { useEventCheckIn } from '@/entities/event/useEventCheckIn'
import { AppList } from '@/shared/components/app-list'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Badge } from '@/shared/ui/badge'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

interface Props {
  /** 헤더에 노출할 일정 정보 (태그·번호·이름·시간·출발지·도착지/장소). `schedule.id` = 일정코드(S/O) */
  schedule: ScheduleItem
  /** 카드 좌측 원형 표시 번호 (없으면 displayIndex 등 외부에서 계산해 전달) */
  scheduleNumber?: number | null
}

const LabelValue = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row items-start">
    <Text variant="m-7" className="w-12 text-gray-2">
      {label}
    </Text>
    <Text variant="m-7" className="flex-1 text-right text-gray-3">
      {value}
    </Text>
  </View>
)

const ParticipantRow = ({ item }: { item: CheckInParticipant }) => {
  const { sw } = useDesignScale()
  return (
    <View className="px-6">
      <View
        style={{ height: sw(72) }}
        className="flex-row items-center justify-between rounded-lg border border-input px-6"
      >
        <Text variant="m-6" className="flex-1 text-foreground" numberOfLines={1}>
          {item.name}
        </Text>
        <Badge variant={item.isCheckedIn ? 'primary' : 'default'}>
          {item.isCheckedIn ? '참가' : '대기'}
        </Badge>
      </View>
    </View>
  )
}

/**
 * 행사 일정 인원 체크 페이지 (운영자 전용)
 *
 * 탭바 숨김은 라우트 본체(`ScheduleCheckInRoute`) 에서만 호출 — 이 컴포넌트에서는
 * 호출하지 않는다 (이중 호출 시 unmount cleanup 순서 경쟁으로 탭바 복원 불안정).
 * 데이터 흐름은 `useEventCheckIn` 훅 참고.
 */
export const EventCheckInPage = ({ schedule, scheduleNumber }: Props) => {
  const insets = useSafeAreaInsets()
  const { participants, checkInCount, totalCount, isLoading, waitingOnly, setWaitingOnly } =
    useEventCheckIn(schedule.id, true)

  const isMove = schedule.type === 'move'

  const listHeader = (
    <View>
      {/* 일정 정보 */}
      <View className="gap-4 px-6 pb-6 pt-2">
        <View className="flex-row">
          <ScheduleTag type={schedule.type} />
        </View>
        <View className="flex-row items-center gap-3">
          {scheduleNumber != null && (
            <View className="h-8 min-h-8 w-8 min-w-8 items-center justify-center rounded-full bg-point-navy">
              <Text variant="body-6" className="text-white">
                {scheduleNumber}
              </Text>
            </View>
          )}
          <Text variant="title-3" className="flex-1 text-foreground">
            {schedule.title}
          </Text>
        </View>
        <View className="gap-1">
          <LabelValue label="시간" value={`${schedule.startTime} - ${schedule.endTime}`} />
          {isMove ? (
            <>
              {schedule.departure.length > 0 && (
                <LabelValue label="출발지" value={schedule.departure} />
              )}
              {schedule.destination.length > 0 && (
                <LabelValue label="도착지" value={schedule.destination} />
              )}
            </>
          ) : (
            schedule.location.length > 0 && <LabelValue label="장소" value={schedule.location} />
          )}
        </View>
      </View>

      {/* 회색 구분선 */}
      <View className="h-2 bg-disabled" />

      {/* 체크인 카운트 + 토글 */}
      <View className="gap-4 px-6 pt-6">
        <View className="flex-row items-center">
          <Text variant="m-4" className="flex-1 text-foreground">
            체크인
          </Text>
          <View className="flex-row items-baseline">
            <Text variant="m-6" className="text-primary">
              {checkInCount.toLocaleString()}
            </Text>
            <Text variant="m-7" className="text-gray-3">
              /{totalCount.toLocaleString()}명
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between rounded-md bg-muted px-5 py-3">
          <Text variant="m-10" className="text-gray-3">
            대기자만 보기
          </Text>
          <Switch
            checked={waitingOnly}
            onValueChange={setWaitingOnly}
            accessibilityLabel="대기자만 보기"
          />
        </View>
      </View>

      <View className="h-4" />
    </View>
  )

  const emptyState = (
    <View className="items-center py-10">
      <Text variant="m-8" className="text-gray-1">
        {waitingOnly ? '대기자가 없습니다.' : '참가자가 없습니다.'}
      </Text>
    </View>
  )

  return (
    <View className="flex-1 bg-background">
      {/* X 닫기 헤더 */}
      <View
        className="flex-row items-center bg-background px-6"
        style={{ paddingTop: insets.top, height: insets.top + 56 }}
        accessibilityRole="header"
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="닫기"
          accessibilityRole="button"
          className="mr-4"
        >
          <IconCancelBlack width={24} height={24} />
        </Pressable>
        <Text variant="title-5" className="flex-1 text-foreground">
          인원 체크
        </Text>
      </View>
      {isLoading ? (
        <EventCheckInPageSkeleton />
      ) : (
        <AppList
          data={participants}
          renderItem={({ item }) => <ParticipantRow item={item} />}
          keyExtractor={(item) => String(item.userClientNo)}
          emptyComponent={emptyState}
          ListHeaderComponent={listHeader}
          ItemSeparatorComponent={() => <View className="h-3" />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 24,
          }}
        />
      )}
    </View>
  )
}

EventCheckInPage.displayName = 'EventCheckInPage'
