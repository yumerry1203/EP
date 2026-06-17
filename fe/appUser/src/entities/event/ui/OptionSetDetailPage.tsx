import IconBack from '@assets/images/icons/icon_back.svg'
import type {
  EventOptionScheduleSetListItem,
  EventOptionScheduleSetListItemItem,
} from '@repo/api/schedule'
import { isEventScheduleUnifiedDto, unifiedOptionRowToOptionSetSummary } from '@repo/api/schedule'
import { router } from 'expo-router'
import * as React from 'react'
import { useCallback, useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { OptionDetailSubItem } from '@/entities/event/ui/OptionDetailSubItem'
import { OptionItemParticipantsModal } from '@/entities/event/ui/OptionItemParticipantsModal'
import { useEventScheduleData } from '@/entities/event/useEventSchedule'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { formatYYYYMMDDHHMMTime } from '@/shared/lib/format'
import { appendTabFrom, eventStackBasePath, toHref } from '@/shared/lib/router'
import { Badge } from '@/shared/ui/badge'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import { OptionSetDetailPageSkeleton } from './OptionSetDetailPageSkeleton'

interface Props {
  eventId: string
  scheduleId: string
  optionScheduleNo: number
  tabFrom?: string
}

/**
 * 운영자 — 옵션일정 보기*/
export const OptionSetDetailPage = ({ eventId, scheduleId, optionScheduleNo, tabFrom }: Props) => {
  const [showCancelled, setShowCancelled] = useState(false)
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({})
  const [participantsItem, setParticipantsItem] =
    useState<EventOptionScheduleSetListItemItem | null>(null)
  const [participantsItemIndex, setParticipantsItemIndex] = useState(0)

  const { data: eventDetail } = useGetEventDetail(eventId)
  const { data: scheduleData, isPending } = useEventScheduleData(eventId, eventDetail?.eventNo)

  const optionSet = useMemo<EventOptionScheduleSetListItem | null>(() => {
    if (!scheduleData) return null
    for (const group of scheduleData.groups) {
      for (const row of group.scheduleList ?? []) {
        if (isEventScheduleUnifiedDto(row) && row.scheduleClassification === 'OPTION') {
          if (row.scheduleNo === optionScheduleNo) {
            return unifiedOptionRowToOptionSetSummary(row)
          }
        }
      }
    }
    return null
  }, [scheduleData, optionScheduleNo])

  const visibleItems = useMemo<EventOptionScheduleSetListItemItem[]>(() => {
    if (!optionSet) return []
    return optionSet.itemList.filter((item) => (showCancelled ? true : item.cancelYn !== 'Y'))
  }, [optionSet, showCancelled])

  const isExpanded = useCallback(
    (itemNo: number, index: number) =>
      expandedItems[itemNo] !== undefined ? expandedItems[itemNo] : index === 0,
    [expandedItems]
  )

  const handleToggle = useCallback((itemNo: number, currentValue: boolean) => {
    setExpandedItems((prev) => ({ ...prev, [itemNo]: !currentValue }))
  }, [])

  const handleOpenParticipants = useCallback(
    (item: EventOptionScheduleSetListItemItem, itemIndex: number) => {
      setParticipantsItem(item)
      setParticipantsItemIndex(itemIndex)
    },
    []
  )

  const handleCloseParticipants = useCallback(() => {
    setParticipantsItem(null)
  }, [])

  const handleNavigateDetail = useCallback(
    (eventScheduleNo: number) => {
      router.push(
        toHref(
          appendTabFrom(
            `${eventStackBasePath(tabFrom)}/${eventId}/schedule/${scheduleId}/detail/${eventScheduleNo}`,
            tabFrom
          )
        )
      )
    },
    [eventId, scheduleId, tabFrom]
  )

  if (isPending) {
    return <OptionSetDetailPageSkeleton />
  }

  if (!optionSet) {
    return (
      <View className="flex-1 bg-background">
        <View className="p-6">
          <Text variant="m-8" className="text-foreground">
            존재하지 않는 옵션일정입니다.
          </Text>
        </View>
      </View>
    )
  }

  const startTime = formatYYYYMMDDHHMMTime(optionSet.startDatetime)
  const endTime = formatYYYYMMDDHHMMTime(optionSet.endDatetime)
  const timeRangeLabel =
    startTime && endTime ? `${startTime} - ${endTime}` : startTime || endTime || ''

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" bounces={false} showsVerticalScrollIndicator={false}>
        <View className="px-6 pt-4">
          {/* 제목 — scheduleName (서버 값 그대로) */}
          <Text variant="title-4" className="text-foreground">
            {optionSet.optionScheduleName}
          </Text>

          {/* 시간 */}
          {timeRangeLabel.length > 0 ? (
            <View className="mt-6 flex-row items-center justify-between">
              <Text variant="m-8" className="text-gray-2">
                시간
              </Text>
              <Text variant="m-8" className="text-gray-3">
                {timeRangeLabel}
              </Text>
            </View>
          ) : null}

          {/* 취소 토글 */}
          <View className="mt-6 flex-row items-center justify-between rounded-lg bg-disabled px-5 py-3">
            <Text variant="body-4" className="text-gray-3">
              취소일정 함께 보기
            </Text>
            <Switch
              checked={showCancelled}
              onValueChange={setShowCancelled}
              accessibilityLabel="취소일정 함께 보기"
            />
          </View>

          {/* 아이템 아코디언 목록 */}
          <View className="mt-6 gap-4 pb-8">
            {visibleItems.length === 0 ? (
              <View className="items-center py-20">
                <Text variant="m-9" className="text-gray-1">
                  표시할 옵션 항목이 없습니다.
                </Text>
              </View>
            ) : (
              visibleItems.map((item, index) => {
                const isCancelled = item.cancelYn === 'Y'
                const itemIndex = optionSet.itemList.findIndex(
                  (i) => i.optionScheduleItemNo === item.optionScheduleItemNo
                )

                // 취소 항목 — 작은 요약 카드 (펼침 없음)
                if (isCancelled) {
                  return (
                    <View
                      key={item.optionScheduleItemNo}
                      className="rounded-2xl border border-input bg-background p-5 opacity-80"
                    >
                      <View className="flex-row items-center justify-between">
                        <Badge variant="primary">{`옵션 ${itemIndex + 1}`}</Badge>
                        <IconBack
                          width={16}
                          height={16}
                          style={{ transform: [{ rotate: '-90deg' }] }}
                        />
                      </View>
                      <View className="mt-3 flex-row items-center gap-2">
                        <Badge variant="disabled" className="shrink-0">
                          취소
                        </Badge>
                        <Text variant="m-7" className="shrink text-gray-1 line-through">
                          {item.itemName}
                        </Text>
                      </View>
                      <View className="mt-4 flex-row items-center justify-between">
                        <Text variant="m-8" className="text-gray-1 line-through">
                          인원
                        </Text>
                        <Text variant="m-8" className="text-gray-1 line-through">
                          {item.participantCount}명
                        </Text>
                      </View>
                    </View>
                  )
                }

                // 활성 항목 — 아코디언
                const open = isExpanded(item.optionScheduleItemNo, index)
                return (
                  <View
                    key={item.optionScheduleItemNo}
                    className="overflow-hidden rounded-2xl border border-input bg-background"
                  >
                    {/* 헤더 (옵션 N 배지 + 화살표 — 토글) */}
                    <Pressable
                      onPress={() => handleToggle(item.optionScheduleItemNo, open)}
                      accessibilityRole="button"
                      accessibilityLabel={`옵션 ${itemIndex + 1} ${open ? '접기' : '펼치기'}`}
                      accessibilityState={{ expanded: open }}
                      className="flex-row items-center justify-between p-5"
                    >
                      <Badge variant="primary">{`옵션 ${itemIndex + 1}`}</Badge>
                      <IconBack
                        width={16}
                        height={16}
                        style={{ transform: [{ rotate: open ? '90deg' : '-90deg' }] }}
                      />
                    </Pressable>

                    {/* itemName + 인원 (항상 노출) */}
                    <View className="px-5 pb-4">
                      <Text variant="m-6" className="text-foreground" numberOfLines={2}>
                        {item.itemName}
                      </Text>
                      <Pressable
                        className="mt-3 flex-row items-center justify-between"
                        accessibilityRole="button"
                        accessibilityLabel="참가자 목록 보기"
                        onPress={() => handleOpenParticipants(item, itemIndex)}
                      >
                        <Text variant="m-8" className="text-gray-2">
                          인원
                        </Text>
                        <View className="flex-row items-center gap-1">
                          <Text variant="m-7" className="text-primary underline underline-offset-2">
                            {item.participantCount}명
                          </Text>
                          <Text variant="m-8" className="text-gray-3">
                            {'>'}
                          </Text>
                        </View>
                      </Pressable>
                    </View>

                    {/* 펼침 — detailList: 마진 없이 카드 폭을 꽉 채운 회색 배경(하단 라운드는 카드 overflow-hidden 이 처리) */}
                    {open && (item.detailList?.length ?? 0) > 0 ? (
                      <View className="gap-6 bg-disabled px-6 py-6">
                        {(item.detailList ?? []).map((d) => (
                          <OptionDetailSubItem
                            key={d.optionScheduleDetailNo}
                            detail={d}
                            isOperator
                            withLeftLine={false}
                            onPressDetail={() => {
                              if (d.optionScheduleDetailNo == null) return
                              handleNavigateDetail(d.optionScheduleDetailNo)
                            }}
                          />
                        ))}
                      </View>
                    ) : null}
                  </View>
                )
              })
            )}
          </View>
        </View>
      </ScrollView>

      <OptionItemParticipantsModal
        open={participantsItem !== null}
        onClose={handleCloseParticipants}
        item={participantsItem}
        itemIndex={participantsItemIndex}
      />
    </View>
  )
}

OptionSetDetailPage.displayName = 'OptionSetDetailPage'
