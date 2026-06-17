import { router } from 'expo-router'
import * as React from 'react'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { hasCourseSchedulesForDate } from '@/entities/event/course.utils'
import { EventGuideInquiryBanner } from '@/entities/event/ui/EventGuideInquiryBanner'
import { EventGuideInquiryModal } from '@/entities/event/ui/EventGuideInquiryModal'
import { ScheduleActionButton } from '@/entities/event/ui/ScheduleActionButton'
import { ScheduleCard } from '@/entities/event/ui/ScheduleCard'
import { useEventScheduleData } from '@/entities/event/useEventSchedule'
import { useEventScheduleDetail } from '@/entities/event/useEventScheduleDetail'
import { useEventTodayExtras } from '@/entities/event/useEventTodayExtras'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { DateSlider } from '@/shared/components/date-slider'
import type { TabFromParam } from '@/shared/lib/router'
import { appendQueryParam, toHref } from '@/shared/lib/router'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import { ScheduleTimelineSkeleton } from './ScheduleTimelineSkeleton'

interface Props {
  eventId: string
  scheduleId: string
  /** 행사 스택 밖 탭에서 진입 시 `?from=` 전파 */
  tabFrom?: TabFromParam
  /** 단체복 옵션 선택 콜백 — mutation 은 route(features)가 소유, entities/ui 는 호출만 */
  onUpdateUniform: (optionNo: number) => void
  isUpdatingUniform: boolean
}

/**
 * 상세 일정 보기 페이지 컴포넌트
 */
export const EventScheduleDetailPage = ({
  eventId,
  scheduleId,
  tabFrom,
  onUpdateUniform,
  isUpdatingUniform,
}: Props) => {
  const { data: event } = useGetEventDetail(eventId)
  const {
    isLoading,
    now,
    eventDates,
    isOperator,
    selectedDate,
    selectedYmd,
    setSelectedDate,
    showPast,
    showCancelled,
    visibleSchedules,
    pastCount,
    hasPastItems,
    yearMonth,
    toggleShowPast,
    toggleShowCancelled,
  } = useEventScheduleDetail(eventId, scheduleId, event?.eventNo)

  // 코스 버튼: 그룹(옵션 detail 포함) 기준으로 좌표 있는 일정 ≥ 1 판정
  const { data: scheduleData } = useEventScheduleData(eventId, event?.eventNo)
  const hasCourseSchedules = hasCourseSchedulesForDate(
    scheduleData?.groups ?? [],
    selectedYmd,
    event?.eventNo
  )

  const [guideSheetOpen, setGuideSheetOpen] = useState(false)

  const {
    uniformRows,
    roomInfo,
    hasRoomAssignment,
    isFetching: isExtrasFetching,
  } = useEventTodayExtras(eventId, selectedYmd)

  if (isLoading) {
    return <ScheduleTimelineSkeleton />
  }

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView className="flex-1 bg-background" edges={['bottom']}>
        <ScrollView
          className="flex-1"
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          <View className="px-6 pt-6">
            {/* 날짜 헤더 */}
            <Text variant="m-5" className="mb-4 text-foreground">
              {yearMonth}
            </Text>

            {/* 날짜 슬라이더 */}
            <DateSlider selectedDate={selectedDate} onChange={setSelectedDate} dates={eventDates} />

            {/* 구분선: -mx-6 으로 부모 px-6 패딩을 상쇄해 full-width 표시 */}
            <View className="-mx-6 mt-8 h-0.5 w-full bg-disabled" />

            {/* 퀵 액션 버튼 (교통·객실·단체복·코스) */}
            {event != null && (
              <>
                <ScheduleActionButton
                  className="mt-6"
                  uniformRows={uniformRows}
                  roomInfo={roomInfo}
                  hasRoomAssignment={hasRoomAssignment}
                  onUpdateUniform={onUpdateUniform}
                  isUpdatingUniform={isUpdatingUniform}
                  isLoadingExtras={isExtrasFetching}
                  hasCourseSchedules={hasCourseSchedules}
                  onPressTransport={() => {
                    router.push(
                      toHref(
                        appendQueryParam(
                          appendQueryParam(
                            appendQueryParam(
                              appendQueryParam('/(app)/today/transport', 'eventCode', event.id),
                              'startDate',
                              event.startDate
                            ),
                            'endDate',
                            event.endDate
                          ),
                          'date',
                          selectedYmd
                        )
                      )
                    )
                  }}
                  onPressCourse={() => {
                    // v1: 코스보기 화면 이동 보류 — 버튼은 노출하되 탭 시 무동작. v2/v3 연결 시 아래 복원.
                    // (복원 시 '@/shared/lib/router' 의 eventStackBasePath, appendTabFrom import 재추가)
                    // const path = `${eventStackBasePath(tabFrom)}/${eventId}/schedule/${scheduleId}/course`
                    // const withTab = tabFrom ? appendTabFrom(path, tabFrom) : path
                    // router.push(toHref(appendQueryParam(withTab, 'date', selectedYmd)))
                  }}
                />

                {/* 행사 안내 및 연락처 배너 — 탭 시 바텀시트 직접 오픈 */}
                <View className="mt-4">
                  <EventGuideInquiryBanner onPress={() => setGuideSheetOpen(true)} />
                </View>
              </>
            )}

            <View className="mt-6">
              {/* 취소 일정 토글 */}
              <View className="flex-row items-center justify-between rounded-lg bg-disabled px-5 py-3">
                <Text variant="body-4" className="text-gray-3">
                  취소일정 함께 보기
                </Text>
                <Switch
                  checked={showCancelled}
                  onValueChange={toggleShowCancelled}
                  accessibilityLabel="취소일정 함께 보기"
                />
              </View>

              {/* 지난 일정 보기 버튼 */}
              {hasPastItems && (
                <Pressable
                  onPress={toggleShowPast}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`
                  }
                  className="mt-8 self-start"
                >
                  <Text variant="m-10" className="text-gray-2 underline">
                    {showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`}
                  </Text>
                </Pressable>
              )}

              {/* 일정 카드 목록 */}
              <View className="mt-6 gap-8">
                {visibleSchedules.map((item) => {
                  const isPast = item.endDate <= now
                  return (
                    <ScheduleCard
                      key={item.id}
                      item={item}
                      eventId={eventId}
                      scheduleId={scheduleId}
                      isPast={isPast}
                      tabFrom={tabFrom}
                      isOperator={isOperator}
                    />
                  )
                })}
              </View>
            </View>
          </View>
        </ScrollView>

        <EventGuideInquiryModal
          open={guideSheetOpen}
          onOpenChange={setGuideSheetOpen}
          guideBody={event?.eventDescription ?? ''}
          contacts={event?.staffContactList ?? []}
        />
      </SafeAreaView>
    </View>
  )
}

EventScheduleDetailPage.displayName = 'EventScheduleDetailPage'
