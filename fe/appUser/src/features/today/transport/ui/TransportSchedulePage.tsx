import { router } from 'expo-router'
import { useMemo } from 'react'
import { Pressable, View } from 'react-native'

import { ScheduleTimelineSkeleton } from '@/entities/event/ui/ScheduleTimelineSkeleton'
import { AppList } from '@/shared/components/app-list'
import { DateSlider } from '@/shared/components/date-slider'
import { DetailHeader } from '@/shared/ui/detail-header'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import type { TransportScheduleGroup } from '../useTransportSchedule'
import { useTransportSchedule } from '../useTransportSchedule'
import { TransportCard } from './TransportCard'

/**
 * TODAY > 교통 배차 정보 화면
 *
 * - DetailHeader "교통 배차 정보" (X = router.back())
 * - 날짜 슬라이더 (DateSlider)
 * - 취소일정 함께 보기 토글
 * - 지난 일정 숨기기/보기 링크 (접속 시각 이전 일정 기본 숨김)
 * - 타임라인 리스트 (AppList — 번호 원형 + 교통수단 카드)
 */
export const TransportSchedulePage = () => {
  const {
    eventCode,
    isLoading,
    isOperator,
    anchorDate,
    afterDays,
    selectedDate,
    setSelectedDate,
    showCancelled,
    setShowCancelled,
    showPast,
    toggleShowPast,
    hasPastItems,
    pastCount,
    transportGroups,
  } = useTransportSchedule()

  const now = useMemo(() => new Date(), [])

  return (
    <View className="flex-1 bg-background">
      <DetailHeader title="교통 배차 정보" leadingIcon="close" onBack={() => router.back()} />
      {isLoading ? (
        <ScheduleTimelineSkeleton />
      ) : (
        <AppList<TransportScheduleGroup>
          data={transportGroups}
          keyExtractor={(group) => String(group.scheduleItem.eventScheduleNo)}
          renderItem={({ item: group, index }) => (
            <TransportCard
              group={group}
              index={index + 1}
              isLast={index === transportGroups.length - 1}
              now={now}
              eventCode={eventCode ?? ''}
              isOperator={isOperator}
            />
          )}
          emptyComponent={
            <View className="items-center justify-center py-20">
              <Text variant="m-8" className="text-gray-1">
                해당 날짜에 교통편이 없습니다.
              </Text>
            </View>
          }
          ListHeaderComponent={
            <View>
              {/* 날짜 슬라이더 */}
              <View className="mt-4">
                <DateSlider
                  anchorDate={anchorDate}
                  selectedDate={selectedDate}
                  onChange={setSelectedDate}
                  after={afterDays}
                />
              </View>

              {/* 날짜 슬라이더 아래 전체폭 구분선 (디자인 — contentContainer 24px 패딩 상쇄) */}
              <View className="-mx-6 mt-4 h-2 bg-disabled" />

              {/* 취소일정 함께 보기 토글 */}
              <View className="mb-2 mt-4 flex-row items-center justify-between rounded-lg bg-disabled px-5 py-3">
                <Text variant="body-4" className="text-foreground">
                  취소일정 함께 보기
                </Text>
                <Switch
                  checked={showCancelled}
                  onValueChange={setShowCancelled}
                  accessibilityLabel="취소일정 함께 보기"
                />
              </View>

              {/* 지난 일정 숨기기/보기 링크 */}
              {hasPastItems && (
                <Pressable
                  onPress={toggleShowPast}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`
                  }
                  className="mb-2 mt-4 self-start"
                >
                  <Text variant="m-10" className="text-gray-2 underline">
                    {showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`}
                  </Text>
                </Pressable>
              )}
            </View>
          }
          contentContainerStyle={CONTENT_CONTAINER_STYLE}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

TransportSchedulePage.displayName = 'TransportSchedulePage'

const CONTENT_CONTAINER_STYLE = { paddingHorizontal: 24, paddingBottom: 40 } as const
