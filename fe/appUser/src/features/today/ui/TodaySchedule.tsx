import type { EventScheduleDateGroup } from '@repo/api/schedule'
import { router } from 'expo-router'
import * as React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'

import { hasCourseSchedulesForDate } from '@/entities/event/course.utils'
import { flattenSchedulesWithOptionSummariesFromGroups } from '@/entities/event/scheduleMapper'
import { EVENT_SCHEDULE_ROUTE_SEGMENT } from '@/entities/event/scheduleRoute'
import { mapTodayAssignedRoom } from '@/entities/event/todayExtrasMapper'
import type { Event, EventStaffContact, Option } from '@/entities/event/types'
import { EventGuideInquiryBanner } from '@/entities/event/ui/EventGuideInquiryBanner'
import { EventGuideInquiryModal } from '@/entities/event/ui/EventGuideInquiryModal'
import { ScheduleActionButton } from '@/entities/event/ui/ScheduleActionButton'
import { ScheduleCard } from '@/entities/event/ui/ScheduleCard'
import { useScheduleDisplayLogic } from '@/entities/event/useScheduleDisplayLogic'
import { useUserSession } from '@/entities/user/useUserSession'
import { useUpdateTodayUniform } from '@/features/today/useUpdateTodayUniform'
import { DateSlider } from '@/shared/components/date-slider'
import type { DayItem } from '@/shared/lib/generateDays'
import { appendQueryParam, toHref } from '@/shared/lib/router'
import { formatDate } from '@/shared/lib/utils'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import { useGetToday } from '../useGetToday'

interface TodaySheetData {
  eventNotice: string
  managerContacts: EventStaffContact[]
}

interface Props {
  event: Event
  /** today 응답의 행사 안내·운영자 연락처 (case 1). useTodayPage 에서 주입. */
  sheetData?: TodaySheetData
  /** today 응답의 일정 그룹 (case 1 = 오늘 1일치). useTodayPage 에서 주입. */
  scheduleDateGroupList: EventScheduleDateGroup[]
  /** getToday 도출 단체복 옵션 (useTodayPage 주입) */
  uniformRows: Option[]
}

const KO_DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

/** YYYYMMDD 범위로 date slider 일자 배열 생성 */
const buildEventDates = (startYmd: string, endYmd: string): DayItem[] => {
  if (startYmd.length < 8 || endYmd.length < 8) return []
  const start = new Date(
    Number(startYmd.slice(0, 4)),
    Number(startYmd.slice(4, 6)) - 1,
    Number(startYmd.slice(6, 8))
  )
  const end = new Date(
    Number(endYmd.slice(0, 4)),
    Number(endYmd.slice(4, 6)) - 1,
    Number(endYmd.slice(6, 8))
  )
  const out: DayItem[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const cur = new Date(d)
    out.push({
      date: String(cur.getDate()),
      day: KO_DAYS[cur.getDay()] ?? '',
      full: cur,
    })
  }
  return out
}

/**
 * TODAY — ONGOING_SINGLE: 현재 진행중인 단일 행사의 일정 요약
 *
 * 데이터 소스 (모든 일정 조회는 `getToday` 만 사용 — `getEventScheduleList` 호출하지 않음):
 * - 선택 날짜가 오늘인 경우: useTodayPage 의 scheduleDateGroupList prop 사용 (추가 호출 없음)
 * - 그 외 날짜: `getToday({ timestamp: 선택일+1200, eventCode })` 를 다시 호출해서 그 날 scheduleDateGroup(단일) 사용
 */
export const TodaySchedule = ({ event, sheetData, scheduleDateGroupList, uniformRows }: Props) => {
  const todayYmd = useMemo(() => formatDate(new Date(), 'yyyyMMdd'), [])
  const eventDates = useMemo(
    () => buildEventDates(event.startDate, event.endDate),
    [event.startDate, event.endDate]
  )

  /** today 응답(오늘)을 ScheduleItem[] 로 평탄화 */
  const todayItems = useMemo(
    () => flattenSchedulesWithOptionSummariesFromGroups(scheduleDateGroupList, event.eventNo),
    [scheduleDateGroupList, event.eventNo]
  )

  /**
   * detail.selectedYmd 를 source-of-truth 로 쓰되, 단방향 동기화 위해 별도 state 보관.
   * 첫 render 에는 todayYmd 로 시작 → isSelectedToday=true → byDate fetch 비활성.
   */
  const [pendingSelectedYmd, setPendingSelectedYmd] = useState<string>(todayYmd)
  const isSelectedToday = pendingSelectedYmd === todayYmd
  const byDateTimestamp = `${pendingSelectedYmd}1200`

  const { data: byDateResponse, isFetching: isByDateFetching } = useGetToday(
    byDateTimestamp,
    event.id,
    !isSelectedToday && !!event.id && pendingSelectedYmd.length === 8
  )

  const byDateItems = useMemo(() => {
    const group = byDateResponse?.eventDetail?.scheduleDateGroup
    const groups = group ? [group] : []
    return flattenSchedulesWithOptionSummariesFromGroups(groups, event.eventNo)
  }, [byDateResponse, event.eventNo])

  const itemsForView = isSelectedToday ? todayItems : byDateItems

  const {
    now,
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
    isOperator,
  } = useScheduleDisplayLogic(itemsForView, {
    eventDates,
    defaultExpandUpcoming: true,
    defaultShowPast: true,
  })

  useEffect(() => {
    if (selectedYmd && selectedYmd !== pendingSelectedYmd) {
      setPendingSelectedYmd(selectedYmd)
    }
  }, [pendingSelectedYmd, selectedYmd])

  /** 퀵메뉴(객실·단체복) 데이터 — getToday 도출 (별도 부가 API 호출 없음) */
  const { data: session } = useUserSession()

  /** 활성 응답(오늘=prop, 그 외=byDate)의 선택 날짜 그룹에서 객실·코스 도출 */
  const activeGroups = useMemo(
    () =>
      isSelectedToday
        ? scheduleDateGroupList
        : byDateResponse?.eventDetail?.scheduleDateGroup
          ? [byDateResponse.eventDetail.scheduleDateGroup]
          : [],
    [isSelectedToday, scheduleDateGroupList, byDateResponse]
  )
  // 선택 날짜 그룹만 매칭 — 해당 날짜에 그룹이 없으면 미배정(다른 날짜 객실로 fallback 금지)
  const selectedGroup = activeGroups.find((g) => g.eventDate === selectedYmd)
  const { roomInfo, hasRoomAssignment } = mapTodayAssignedRoom(selectedGroup?.assignedRoom)

  const updateUniformMutation = useUpdateTodayUniform(
    event.id,
    session?.userClientNo,
    session?.userCode
  )

  const hasCourseSchedules = useMemo(
    () => hasCourseSchedulesForDate(activeGroups, selectedYmd, event.eventNo),
    [activeGroups, selectedYmd, event.eventNo]
  )

  const [guideSheetOpen, setGuideSheetOpen] = useState(false)
  const guideBody = sheetData?.eventNotice ?? ''
  const contacts = sheetData?.managerContacts ?? []

  return (
    <View className="mt-8">
      {/* 날짜 헤더 + DateSlider */}
      <Text variant="m-5" className="mb-4 text-foreground">
        {yearMonth}
      </Text>
      <DateSlider selectedDate={selectedDate} onChange={setSelectedDate} dates={eventDates} />

      {/* 퀵 액션 버튼 — uniformRows: 행사 레벨(날짜 무관, useTodayPage 주입), roomInfo: 선택 날짜별(getToday 도출) */}
      <ScheduleActionButton
        className="mt-6"
        uniformRows={uniformRows}
        roomInfo={roomInfo}
        hasRoomAssignment={hasRoomAssignment}
        onUpdateUniform={(optNo) => {
          updateUniformMutation.mutate({ eventCode: event.id, optionNo: optNo })
        }}
        isUpdatingUniform={updateUniformMutation.isPending}
        isLoadingExtras={!isSelectedToday && isByDateFetching}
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
          // const path = `/(app)/today/events/${event.id}/schedule/${EVENT_SCHEDULE_ROUTE_SEGMENT}/course`
          // router.push(toHref(appendQueryParam(path, 'date', selectedYmd)))
        }}
      />

      {/* 행사 안내 및 연락처 배너 */}
      <View className="mt-4">
        <EventGuideInquiryBanner onPress={() => setGuideSheetOpen(true)} />
      </View>

      <EventGuideInquiryModal
        open={guideSheetOpen}
        onOpenChange={setGuideSheetOpen}
        guideBody={guideBody}
        contacts={contacts}
      />

      {/* 일정 목록 */}
      <View className="mt-6">
        {/* 취소 일정 토글 */}
        <View className="flex-row items-center justify-between rounded-lg bg-disabled px-5 py-3">
          <Text variant="body-4" className="text-foreground">
            취소일정 함께 보기
          </Text>
          <Switch
            checked={showCancelled}
            onValueChange={toggleShowCancelled}
            accessibilityLabel="취소일정 함께 보기"
          />
        </View>

        {/* 지난 일정 보기 */}
        {hasPastItems && (
          <Pressable
            className="mt-8 self-start"
            onPress={toggleShowPast}
            accessibilityRole="button"
            accessibilityLabel={showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`}
          >
            <Text variant="m-10" className="text-gray-2 underline">
              {showPast ? '지난 일정 숨기기' : `지난 일정 보기 (${pastCount})`}
            </Text>
          </Pressable>
        )}

        {/* 카드 목록 — 다른 날짜 fetch 중에는 로딩 표시 */}
        <View className="mt-6 gap-8">
          {!isSelectedToday && isByDateFetching && visibleSchedules.length === 0 ? (
            <Text variant="m-10" className="text-gray-2">
              불러오는 중…
            </Text>
          ) : (
            visibleSchedules.map((item) => {
              const isPast = item.endDate <= now
              return (
                <ScheduleCard
                  key={item.id}
                  item={item}
                  eventId={event.id}
                  scheduleId={EVENT_SCHEDULE_ROUTE_SEGMENT}
                  isPast={isPast}
                  tabFrom="today"
                  isOperator={isOperator}
                />
              )
            })
          )}
        </View>
      </View>
    </View>
  )
}

TodaySchedule.displayName = 'TodaySchedule'
