import IconAdmin from '@assets/images/common/icon_admin.svg'
import IconAdmin2 from '@assets/images/common/icon_admin2.svg'
import IconAirplane from '@assets/images/common/icon_airplane.svg'
import IconBus from '@assets/images/common/icon_bus.svg'
import type { EventScheduleDateGroup } from '@repo/api/schedule'
import { isEventScheduleUnifiedDto } from '@repo/api/schedule'
import type { TodayGetResponse } from '@repo/api/today'
import { useCodeList } from '@repo/common-code'
import { useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams, useSegments } from 'expo-router'
import { useCallback, useMemo } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { canShowScheduleMap } from '@/entities/event/course.utils'
import { flattenOptionScheduleItemsFromGroups } from '@/entities/event/optionMapper'
import { eventsScheduleDataQueryKey } from '@/entities/event/queryKeys'
import { flattenSchedulesWithOptionSummariesFromGroups } from '@/entities/event/scheduleMapper'
import type { EventScheduleData } from '@/entities/event/useEventSchedule'
import { useIsOperator } from '@/entities/user/useIsOperator'
import { appendTabFrom, eventStackBasePath, toHref } from '@/shared/lib/router'
import { Button } from '@/shared/ui/button'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'
interface Props {
  eventId: string
  scheduleId: string
  detailId: string
}

/**
 * 단일 일정 상세 페이지
 */
export const ScheduleDetailPage = ({ eventId, scheduleId, detailId }: Props) => {
  const { from } = useLocalSearchParams<{ from?: string }>()
  // today 탭 mirror 라우트에서 렌더링되면 segments[1] === 'today' → today base 사용.
  // 이 page 는 today 라우트에서도 import 되므로 segments 로 자동 감지가 from prop 보다 안전.
  const segments = useSegments() as string[]
  const tabFrom = segments[1] === 'today' ? 'today' : from
  const basePath = eventStackBasePath(tabFrom)

  // 목록 화면이 이미 받아둔 getToday 쿼리 캐시를 직접 읽는다 — 추가 fetch 없음.
  // 날짜별로 흩어진 캐시(전체날짜·선택날짜·오늘)를 eventDate 기준 union 으로 합쳐,
  // 어느 날짜 일정 상세든 찾을 수 있게 한다. (별도 store 불필요 — 캐시가 단일 출처)
  const queryClient = useQueryClient()
  const { groups, eventNo } = useMemo(() => {
    const byDate = new Map<string, EventScheduleDateGroup>()
    let no: number | undefined
    const add = (gs?: EventScheduleDateGroup[] | null) => {
      for (const g of gs ?? []) if (g?.eventDate) byDate.set(g.eventDate, g)
    }
    // ① 행사 일정목록(전체 날짜) — EventScheduleDetailPage 가 채움
    const eventsData = queryClient.getQueryData<EventScheduleData>(
      eventsScheduleDataQueryKey(eventId)
    )
    add(eventsData?.groups)
    no = eventsData?.eventNo
    // ② TODAY 날짜별 getToday(선택 날짜들) — TodaySchedule/useEventTodayExtras 가 채움.
    // todayByDateQueryKey = ['today','by-date',eventCode,timestamp] 의 prefix 로 전 날짜 매칭.
    for (const [, resp] of queryClient.getQueriesData<TodayGetResponse>({
      queryKey: ['today', 'by-date', eventId],
    })) {
      const g = resp?.eventDetail?.scheduleDateGroup
      add(g ? [g] : undefined)
      no = no ?? resp?.eventDetail?.eventNo
    }
    // ③ TODAY 홈(오늘 1일치) — eventCode 일치 시에만
    const todayHome = queryClient.getQueryData<TodayGetResponse>(['today'])
    if (todayHome?.eventDetail?.eventCode === eventId) {
      const g = todayHome.eventDetail.scheduleDateGroup
      add(g ? [g] : undefined)
      no = no ?? todayHome.eventDetail.eventNo
    }
    const merged = [...byDate.values()].sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    return { groups: merged, eventNo: no }
  }, [queryClient, eventId])

  // 일반 + 옵션 요약 일정 목록 (타임라인용)
  const scheduleItems = useMemo(
    () => flattenSchedulesWithOptionSummariesFromGroups(groups, eventNo),
    [groups, eventNo]
  )

  // 옵션 detail 항목은 타임라인 평탄화에 포함되지 않으므로 raw groups 에서 별도 추출
  const optionDetailItems = useMemo(
    () => flattenOptionScheduleItemsFromGroups(groups, eventNo),
    [groups, eventNo]
  )

  const { detail, scheduleIndex } = useMemo(() => {
    const allItems = [...scheduleItems, ...optionDetailItems]
    const byIdIndex = allItems.findIndex((s) => s.id === detailId)
    if (byIdIndex !== -1) {
      return { detail: allItems[byIdIndex], scheduleIndex: byIdIndex + 1 }
    }
    const detailNo = Number(detailId)
    if (Number.isFinite(detailNo) && detailNo > 0) {
      const byNoIndex = allItems.findIndex((s) => s.eventScheduleNo === detailNo)
      if (byNoIndex !== -1) {
        return { detail: allItems[byNoIndex], scheduleIndex: byNoIndex + 1 }
      }
    }
    return { detail: undefined, scheduleIndex: undefined }
  }, [scheduleItems, optionDetailItems, detailId])

  const { list: transportTypeList } = useCodeList('TRANSPORT_TYPE')
  const transportTypeLabelMap = useMemo(
    () => Object.fromEntries(transportTypeList.map((o) => [o.value, o.label])),
    [transportTypeList]
  )

  const { isOperator } = useIsOperator()

  // 교통수단 정보 = snapshot groups 의 scheduleList 항목별 assignedTransport(단건)에서 도출.
  // (서버 정본 2026-06: assignedTransportList 제거 → 일정 항목별 단건 포함)
  const transport = useMemo(() => {
    const scheduleNo = detail?.eventScheduleNo
    if (scheduleNo == null) return undefined
    for (const group of groups) {
      for (const row of group.scheduleList ?? []) {
        if (!isEventScheduleUnifiedDto(row)) continue
        if (row.scheduleClassification !== 'NORMAL') continue
        if (row.scheduleNo !== scheduleNo) continue
        if (row.assignedTransport) return row.assignedTransport
      }
    }
    return undefined
  }, [groups, detail?.eventScheduleNo])

  // 지도 활성 조건: ScheduleMapPage와 동일한 검색어가 도출될 때만 진입 허용
  // 0,0(0E-7) 좌표는 지도 미설정으로 보고 버튼 숨김 — canShowScheduleMap 참고
  const canOpenMap = detail != null && canShowScheduleMap(detail)

  const handleOpenParticipants = useCallback(() => {
    const timeRange =
      detail?.startTime && detail?.endTime ? `${detail.startTime} ~ ${detail.endTime}` : ''
    const params = new URLSearchParams({
      eventScheduleCode: detail?.id ?? '',
      scheduleType: detail?.type ?? '',
      scheduleIndex: scheduleIndex != null ? String(scheduleIndex) : '',
      scheduleName: detail?.title ?? '',
      timeRange,
      departure: detail?.departure ?? '',
      // 비이동 일정은 장소가 location(arrival ?? departure)에 있음 — destination(arrival 단건)은 공란일 수 있어
      // 상세 페이지 렌더(detail.location)와 동일 소스를 넘긴다. 수신부는 비이동 시 이 값을 "장소"로 표시.
      destination: detail?.type === 'move' ? (detail?.destination ?? '') : (detail?.location ?? ''),
      isMove: detail?.type === 'move' ? '1' : '0',
    })
    const path = appendTabFrom(
      `${basePath}/${eventId}/schedule/${scheduleId}/detail/${detailId}/participants?${params.toString()}`,
      tabFrom
    )
    router.push(toHref(path))
  }, [basePath, detail, detailId, eventId, scheduleId, scheduleIndex, tabFrom])

  const handleOpenMap = useCallback(() => {
    if (!canOpenMap) return
    const path = appendTabFrom(
      `${basePath}/${eventId}/schedule/${scheduleId}/detail/${detailId}/map`,
      tabFrom
    )
    router.push(toHref(path))
  }, [basePath, canOpenMap, detailId, eventId, scheduleId, tabFrom])

  if (!detail) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="p-6">
          <Text variant="m-8" className="text-foreground">
            존재하지 않는 일정입니다.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  const isBus = transport?.transportType === 'BUS'
  const isAir = transport?.transportType === 'AIR'
  const transportLabel = isBus
    ? (transportTypeLabelMap['BUS'] ?? '')
    : transport?.transportProviderName || (transportTypeLabelMap['AIR'] ?? '')
  const transportNumber = transport?.transportIdentifier ?? ''

  return (
    <SafeAreaView className="flex-1 bg-disabled" edges={['bottom']}>
      <ScrollView
        className="flex-1"
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="bg-background p-6 pb-12">
          <ScheduleTag type={detail.type} />

          <View className="mt-4 flex-row items-center gap-3">
            <View className="h-8 min-h-8 w-8 min-w-8 items-center justify-center rounded-full bg-point-navy">
              <Text variant="body-6" className="text-white">
                {scheduleIndex ?? 1}
              </Text>
            </View>
            <Text variant="title-3" className="flex-1 text-foreground">
              {detail.title}
            </Text>
          </View>

          <View className="mt-5 gap-1">
            <View className="flex-row items-start justify-between gap-4">
              <Text variant="m-7" className="shrink-0 text-gray-2">
                시간
              </Text>
              <Text variant="m-7" className="flex-1 text-right text-gray-3">
                {detail.startTime} ~ {detail.endTime}
              </Text>
            </View>
            {detail.type === 'move' ? (
              <>
                {detail.departure.length > 0 && (
                  <View className="flex-row items-start justify-between gap-4">
                    <Text variant="m-7" className="shrink-0 text-gray-2">
                      출발지
                    </Text>
                    <Text variant="m-7" className="flex-1 text-right text-gray-3">
                      {detail.departure}
                    </Text>
                  </View>
                )}
                {detail.destination.length > 0 && (
                  <View className="flex-row items-start justify-between gap-4">
                    <Text variant="m-7" className="shrink-0 text-gray-2">
                      도착지
                    </Text>
                    <Text variant="m-7" className="flex-1 text-right text-gray-3">
                      {detail.destination}
                    </Text>
                  </View>
                )}
              </>
            ) : (
              detail.location.length > 0 && (
                <View className="flex-row items-start justify-between gap-4">
                  <Text variant="m-7" className="shrink-0 text-gray-2">
                    장소
                  </Text>
                  <Text variant="m-7" className="flex-1 text-right text-gray-3">
                    {detail.location}
                  </Text>
                </View>
              )
            )}
            {isOperator && (
              <Pressable
                className="flex-row items-start justify-between gap-4"
                accessibilityRole="button"
                accessibilityLabel="인원 보기"
                onPress={handleOpenParticipants}
              >
                <Text variant="m-7" className="shrink-0 text-gray-2">
                  인원
                </Text>
                <Text variant="m-7" className="flex-1 text-right text-primary">
                  {detail.peopleNum}명 {'>'}
                </Text>
              </Pressable>
            )}
          </View>

          {detail.mapNoti.length > 0 && (
            <View className="mt-4 rounded-xl border border-input p-5">
              <Text variant="m-8" className="text-gray-3">
                {detail.mapNoti}
              </Text>
            </View>
          )}

          {/* 위치 정보 있을 때만 노출 — 없으면 상세는 보되 지도보기 버튼만 숨김 */}
          {canOpenMap && (
            <Button variant="default" size="lg" className="mt-4 w-full" onPress={handleOpenMap}>
              지도 보기
            </Button>
          )}
        </View>

        <View className="flex-1 gap-12 bg-disabled px-6 pt-12" style={{ paddingBottom: 60 }}>
          {transport && (
            <View>
              <Text variant="m-6" className="text-foreground">
                교통수단 정보
              </Text>
              <View className="mt-3 gap-3 rounded-lg border border-input bg-background px-6 py-5">
                <View className="flex-row items-center justify-between">
                  <Text variant="m-7" className="text-foreground">
                    {transportLabel}
                  </Text>
                  <Text variant="m-7" className="text-gray-3">
                    {transportNumber}
                    {isBus ? '호 차' : ''}
                  </Text>
                </View>
                <View className="flex-row items-center justify-between rounded-md bg-disabled px-5 py-3">
                  <View className="flex-row items-center gap-2">
                    <Text variant="m-11" className="text-gray-3">
                      출발
                    </Text>
                    <Text variant="m-4" className="text-foreground">
                      {detail.startTime}
                    </Text>
                  </View>
                  {isAir ? (
                    <IconAirplane width={44} height={20} />
                  ) : (
                    <IconBus width={44} height={20} />
                  )}
                  <View className="flex-row items-center gap-2">
                    <Text variant="m-11" className="text-gray-3">
                      도착
                    </Text>
                    <Text variant="m-4" className="text-foreground">
                      {detail.endTime}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {isOperator && detail.adminNoti.length > 0 && (
            <View>
              <View className="flex-row items-center gap-3">
                <IconAdmin width={40} height={40} />
                <Text variant="m-6" className="text-foreground">
                  운영자 공지
                </Text>
              </View>
              <View className="mt-3 rounded-2xl rounded-tl-none border border-input bg-background p-5">
                <Text variant="m-8" className="text-foreground">
                  {detail.adminNoti}
                </Text>
              </View>
            </View>
          )}

          {detail.eventNoti.length > 0 && (
            <View>
              <View className="flex-row items-center gap-3">
                <IconAdmin2 width={40} height={40} />
                <Text variant="m-6" className="text-foreground">
                  일정 공지
                </Text>
              </View>
              <View className="mt-3 rounded-2xl rounded-tl-none border border-input bg-background p-5">
                <Text variant="m-8" className="text-foreground">
                  {detail.eventNoti}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

ScheduleDetailPage.displayName = 'ScheduleDetailPage'
