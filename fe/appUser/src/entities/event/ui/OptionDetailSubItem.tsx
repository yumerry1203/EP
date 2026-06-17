import type { EventOptionScheduleSetListItemDetail } from '@repo/api/schedule'
import * as React from 'react'
import { View } from 'react-native'

import { toScheduleTagType } from '@/entities/event/scheduleMapper'
import { NoticeBottomSheet } from '@/shared/components/notice-bottom-sheet'
import { formatYYYYMMDDHHMMTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

/**
 * 라벨(좌, gray-2) + 값(우측 정렬, gray-3) — 옵션/일반 일정 카드에서 공통 사용.
 */
export const LabelValueRow = ({
  label,
  value,
  valueClassName,
  isPast,
}: {
  label: string
  value: string
  valueClassName?: string
  isPast?: boolean
}) => (
  <View className="flex-row items-center justify-between gap-3">
    <Text variant="m-8" className={cn('text-gray-2', isPast && 'text-gray-1')}>
      {label}
    </Text>
    <Text
      variant="m-8"
      numberOfLines={1}
      className={cn('flex-1 text-right text-gray-3', isPast && 'text-gray-1', valueClassName)}
    >
      {value}
    </Text>
  </View>
)
LabelValueRow.displayName = 'LabelValueRow'

interface OptionDetailSubItemProps {
  detail: EventOptionScheduleSetListItemDetail
  isPast?: boolean
  isOperator?: boolean
  onPressDetail?: (detail: EventOptionScheduleSetListItemDetail) => void
  /**
   * 좌측 세로선(border-l) 표시 여부.
   * - true (기본): TODAY 옵션 카드 — 부모 타임라인에 이어지는 stub 효과
   * - false: 옵션일정 보기 페이지 — 카드 내부 stack 으로 inline 표시
   */
  withLeftLine?: boolean
}

/**
 * OPTION 행 내부의 itemList[i].detailList[j]를 인라인 sub-item 으로 렌더링.
 * Figma: 옵션일정 카드 안의 서브 일정(식사/이동/투어) — tag/time/장소/공지·상세 버튼.
 *
 * features/today, features/events 의 옵션 관련 화면에서 공유.
 */
export const OptionDetailSubItem = ({
  detail,
  isPast,
  isOperator,
  onPressDetail,
  withLeftLine = true,
}: OptionDetailSubItemProps) => {
  const [openAdmin, setOpenAdmin] = React.useState(false)
  const [openEvent, setOpenEvent] = React.useState(false)

  const tagType = toScheduleTagType(detail.scheduleType ?? '')
  const isMove = tagType === 'move'
  const startTime = formatYYYYMMDDHHMMTime(detail.startDatetime)
  const endTime = formatYYYYMMDDHHMMTime(detail.endDatetime)
  const departure = detail.departurePlaceName?.trim() ?? ''
  const arrival = detail.arrivalPlaceName?.trim() ?? ''
  const place = arrival || departure
  const operatorNoti = detail.operatorNoticeContent?.trim() ?? ''
  const eventNoti = detail.allNoticeContent?.trim() ?? ''

  return (
    <View className={cn(withLeftLine && 'border-l border-line pl-5')}>
      <ScheduleTag type={tagType} />

      <Text variant="m-6" className={cn('mt-3 text-foreground', isPast && 'text-gray-1')}>
        {startTime} - {endTime}
      </Text>

      <View className="mt-3 gap-2">
        {isMove ? (
          <>
            {departure.length > 0 && (
              <LabelValueRow label="출발지" value={departure} isPast={isPast} />
            )}
            {arrival.length > 0 && <LabelValueRow label="도착지" value={arrival} isPast={isPast} />}
          </>
        ) : (
          place.length > 0 && <LabelValueRow label="장소" value={place} isPast={isPast} />
        )}
      </View>

      {(isOperator && operatorNoti.length > 0) || eventNoti.length > 0 ? (
        <View className="mt-4 flex-row gap-2">
          {isOperator && operatorNoti.length > 0 && (
            <Button variant="muted" className="flex-1" onPress={() => setOpenAdmin(true)}>
              운영자 공지
            </Button>
          )}
          {eventNoti.length > 0 && (
            <Button variant="muted" className="flex-1" onPress={() => setOpenEvent(true)}>
              일정 공지
            </Button>
          )}
        </View>
      ) : null}

      <Button variant="muted" className="mt-2 w-full" onPress={() => onPressDetail?.(detail)}>
        상세 보기
      </Button>

      <NoticeBottomSheet
        open={openAdmin}
        onOpenChange={setOpenAdmin}
        variant="operator"
        content={operatorNoti}
      />

      <NoticeBottomSheet
        open={openEvent}
        onOpenChange={setOpenEvent}
        variant="schedule"
        content={eventNoti}
      />
    </View>
  )
}

OptionDetailSubItem.displayName = 'OptionDetailSubItem'
