import IconBack from '@assets/images/icons/icon_back.svg'
import IconTransportAir from '@assets/images/icons/icon_transport_air.svg'
import IconTransportBus from '@assets/images/icons/transport_off.svg'
import { router } from 'expo-router'
import { useState } from 'react'
import { type LayoutChangeEvent, Pressable, View } from 'react-native'

import { colors } from '@/shared/config/theme'
import { formatHHMM, formatYYYYMMDDHHMMTime, parseYYYYMMDDHHMM } from '@/shared/lib/format'
import { appendQueryParam, toHref } from '@/shared/lib/router'
import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'

import type { TransportScheduleGroup } from '../useTransportSchedule'

interface TransportCardProps {
  /** 일정 그룹 (1 일정 + N 교통수단) */
  group: TransportScheduleGroup
  /** 전체 일정 중 이 그룹의 1-based 순번 (타임라인 번호 원형에 표시) */
  index: number
  /** 마지막 그룹 여부 — 연결선 제거용 */
  isLast: boolean
  /** 접속 기준 현재 시각 (부모에서 memoize해 내려줌) */
  now: Date
  eventCode: string
  isOperator: boolean
}

/**
 * 교통 배차 타임라인 카드 — 1개 일정 + 배정 교통수단 목록
 *
 * 레이아웃: [좌] 번호 원형 + 세로 연결선 / [우] 일정 헤더 + 교통수단 카드
 */
export const TransportCard = ({
  group,
  index,
  isLast,
  now,
  eventCode,
  isOperator,
}: TransportCardProps) => {
  const { scheduleItem, transports } = group

  const isCancelled = scheduleItem.cancelYn === 'Y'
  const endDate = parseYYYYMMDDHHMM(scheduleItem.endDatetime)
  const isPast = !isCancelled && endDate != null && endDate <= now

  // 번호 원형: 진행·예정=point-navy / 지난·취소=input(#ddd). 숫자는 항상 흰색(디자인)
  const dotBg = isCancelled || isPast ? 'bg-input' : 'bg-point-navy'
  const dotText = 'text-white'

  const startTime = formatYYYYMMDDHHMMTime(scheduleItem.startDatetime)
  const endTime = formatYYYYMMDDHHMMTime(scheduleItem.endDatetime)
  const timeRange = startTime && endTime ? `${startTime} ~ ${endTime}` : startTime || endTime || ''

  const scheduleNameStyle = isCancelled
    ? 'text-gray-1 line-through'
    : isPast
      ? 'text-gray-2'
      : 'text-foreground'

  const timeStyle = isCancelled || isPast ? 'text-gray-1' : 'text-gray-2'

  const hasMultipleTransports = transports.length > 1

  // 우측 내용 높이를 측정해 연결선 높이를 직접 지정한다.
  // (FlashList 셀에서 flex-1/stretch 가 세로로 늘어나지 않아 고정 높이로 그린다)
  const [contentHeight, setContentHeight] = useState(0)
  const onContentLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height
    if (h !== contentHeight) setContentHeight(h)
  }
  // 원형(32) + 위쪽 여백(4) 아래부터 카드 하단까지
  const lineHeight = Math.max(contentHeight - 36, 0)

  return (
    <View className="flex-row">
      {/* ── 좌: 번호 원형 + 세로 연결선 ─────────────────────────────────── */}
      <View className="items-center" style={{ width: 32 }}>
        <View
          className={cn('h-8 w-8 items-center justify-center rounded-full', dotBg)}
          accessibilityLabel={`${index}번 일정`}
        >
          <Text variant="m-6" className={dotText}>
            {index}
          </Text>
        </View>
        {/* 세로 연결선 (마지막 제외) — 측정한 카드 높이로 고정 (원형 아래~카드 하단) */}
        {!isLast && contentHeight > 36 && (
          <View className="bg-input" style={{ width: 2, height: lineHeight, marginTop: 4 }} />
        )}
      </View>

      {/* ── 우: 일정 헤더 + 교통수단 카드 ──────────────────────────────── */}
      <View className="flex-1 pb-8 pl-3" onLayout={onContentLayout}>
        {/* 일정 헤더 — 시간(1행) / [취소칩]·일정명(2행, 세로 스택) */}
        <View className="mb-3">
          <Text variant="m-8" className={timeStyle}>
            {timeRange}
          </Text>
          <View className="mt-1 flex-row items-center gap-2">
            {isCancelled && (
              <View className="rounded-sm bg-disabled px-2 py-0.5">
                <Text variant="m-12" className="text-gray-1">
                  취소
                </Text>
              </View>
            )}
            <Text variant="m-4" className={cn('flex-1', scheduleNameStyle)} numberOfLines={2}>
              {scheduleItem.scheduleName}
            </Text>
          </View>
        </View>

        {/* 교통수단 카드 목록 */}
        {hasMultipleTransports ? (
          // 2개 이상: 좌측 보조선 + 서브카드
          <View className="flex-row">
            <View className="mr-3 w-0.5 bg-line" />
            <View className="flex-1 gap-3">
              {transports.map((transport) => (
                <TransportDetailCard
                  key={transport.eventTransportNo ?? transport.transportIdentifier}
                  transport={transport}
                  scheduleItem={scheduleItem}
                  eventCode={eventCode}
                  isOperator={isOperator}
                  isPast={isPast}
                  isCancelled={isCancelled}
                  index={index}
                />
              ))}
            </View>
          </View>
        ) : (
          // 1개: 직접 렌더
          transports[0] != null && (
            <TransportDetailCard
              transport={transports[0]}
              scheduleItem={scheduleItem}
              eventCode={eventCode}
              isOperator={isOperator}
              isPast={isPast}
              isCancelled={isCancelled}
              index={index}
            />
          )
        )}
      </View>
    </View>
  )
}

TransportCard.displayName = 'TransportCard'

// ─── 개별 교통수단 상세 카드 ──────────────────────────────────────────────────

interface TransportDetailCardProps {
  transport: import('../useTransportSchedule').TransportScheduleGroup['transports'][number]
  scheduleItem: import('../useTransportSchedule').TransportScheduleItem
  eventCode: string
  isOperator: boolean
  /** 지난·취소 일정이면 회색(탑승마감도 회색), 취소면 취소선 */
  isPast: boolean
  isCancelled: boolean
  /** 타임라인 번호 원형 표시용 1-based 순번 — info 페이지에 전달 */
  index: number
}

const TransportDetailCard = ({
  transport,
  scheduleItem,
  eventCode,
  isOperator,
  isPast,
  isCancelled,
  index,
}: TransportDetailCardProps) => {
  const isAir = transport.transportType === 'AIR'
  const muted = isPast || isCancelled
  const labelCls = cn('text-gray-2', muted && 'text-gray-1', isCancelled && 'line-through')
  const valueCls = cn(
    'flex-1 text-right text-gray-3',
    muted && 'text-gray-1',
    isCancelled && 'line-through'
  )
  // 탑승 마감시간: 활성=빨강, 지난·취소=회색
  const deadlineCls = cn(
    'flex-1 text-right text-danger',
    muted && 'text-gray-1',
    isCancelled && 'line-through'
  )

  const handlePressPassengerCount = () => {
    if (!isOperator) return
    if (transport.eventTransportNo == null) return

    let path = appendQueryParam('/(app)/today/transport/info', 'eventCode', eventCode)
    path = appendQueryParam(path, 'eventScheduleNo', scheduleItem.eventScheduleNo)
    path = appendQueryParam(path, 'eventTransportNo', transport.eventTransportNo)
    path = appendQueryParam(path, 'index', index)
    router.push(toHref(path))
  }

  return (
    <View className="gap-3">
      {/* 행: 라벨 좌 / 값 우정렬 (테두리 박스 없음 — 디자인) */}
      <View className="gap-1">
        <View className="flex-row items-center">
          <Text variant="m-7" className={labelCls}>
            출발지
          </Text>
          <Text variant="m-7" className={valueCls} numberOfLines={1}>
            {scheduleItem.departurePlaceName ?? '-'}
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text variant="m-7" className={labelCls}>
            도착지
          </Text>
          <Text variant="m-7" className={valueCls} numberOfLines={1}>
            {scheduleItem.arrivalPlaceName ?? '-'}
          </Text>
        </View>
        {/* 인원 행 — 관리자만, 도착지와 탑승마감 사이. 초록 링크(밑줄)+chevron → 인원체크 이동 */}
        {isOperator && (
          <Pressable
            onPress={handlePressPassengerCount}
            accessibilityRole="button"
            accessibilityLabel="인원 정보 보기"
            className="flex-row items-center"
          >
            <Text variant="m-7" className={labelCls}>
              인원
            </Text>
            <View className="flex-1 flex-row items-center justify-end gap-1">
              <Text variant="m-6" className="text-primary underline">
                {transport.boardingPassengerCount ?? 0}명
              </Text>
              <IconBack width={16} height={16} style={{ transform: [{ rotate: '180deg' }] }} />
            </View>
          </Pressable>
        )}
        <View className="flex-row items-center">
          <Text variant="m-7" className={labelCls}>
            탑승 마감시간
          </Text>
          <Text variant="m-7" className={deadlineCls}>
            {formatHHMM(transport.boardingDeadlineTime) || '-'}
          </Text>
        </View>
      </View>

      {/* 차량/편명 칩 — 가운데정렬 연회색 칩, 표시용(탭 동작 없음) */}
      {transport.transportIdentifier != null && transport.transportIdentifier.length > 0 && (
        <View className="h-10 flex-row items-center justify-center gap-2 rounded-sm bg-disabled px-4">
          {isAir ? (
            <IconTransportAir width={16} height={16} color={muted ? colors.gray1 : colors.gray3} />
          ) : (
            <IconTransportBus width={16} height={16} color={muted ? colors.gray1 : colors.gray3} />
          )}
          <Text variant="m-6" className={muted ? 'text-gray-1' : 'text-gray-3'} numberOfLines={1}>
            {transport.transportIdentifier}
          </Text>
        </View>
      )}
    </View>
  )
}

TransportDetailCard.displayName = 'TransportDetailCard'
