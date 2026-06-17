import IconCancel from '@assets/images/icons/icon_cancel.svg'
import { useRouter } from 'expo-router'
import * as React from 'react'
import { Pressable, View } from 'react-native'

import type { DisplaySchedule } from '@/entities/event/displaySchedule'
import { LabelValueRow, OptionDetailSubItem } from '@/entities/event/ui/OptionDetailSubItem'
import { NoticeBottomSheet } from '@/shared/components/notice-bottom-sheet'
import type { TabFromParam } from '@/shared/lib/router'
import { appendTabFrom, eventStackBasePath, toHref } from '@/shared/lib/router'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

interface Props {
  item: DisplaySchedule
  eventId: string
  scheduleId: string
  isPast?: boolean
  type?: 'line' | 'default'
  /** 상위 화면 `?from=` — 옵션/상세로 푸시 시 전달 */
  tabFrom?: TabFromParam
  /** 운영자 여부 (O/R/A/P 역할) */
  isOperator?: boolean
  /**
   * 일반+옵션 병합 목록 기준 표시 번호. 지정 시 `item.displayIndex` 대신 사용.
   * `null`이면 취소 행 — 원형에 숫자 대신 X.
   */
  mergedListIndex?: number | null
}

export const ScheduleCard = ({
  item,
  eventId,
  scheduleId,
  isPast,
  type = 'default',
  tabFrom,
  isOperator = false,
  mergedListIndex,
}: Props) => {
  const isCancelled = item.isCancel === true
  const showCancelMarker =
    mergedListIndex !== undefined
      ? mergedListIndex === null || isCancelled
      : isCancelled || item.displayIndex === null
  const circleNumber = mergedListIndex !== undefined ? mergedListIndex : item.displayIndex
  const router = useRouter()
  const line = type === 'line'
  const activeOptionItems = item.optionSet?.itemList?.filter((i) => i.cancelYn !== 'Y') ?? []
  const isOptionRow = activeOptionItems.length > 0
  const [openAdminPop, setOpenAdminPop] = React.useState(false)
  const [openEventPop, setOpenEventPop] = React.useState(false)

  // tabFrom 에 따라 today / events 탭 stack 의 base path 결정.
  // today 진입 시에는 today 탭 stack 안에 push 되어 iOS 스와이프-뒤로가기가 자연스럽게 복귀.
  const basePath = eventStackBasePath(tabFrom)

  const handleOpenCheckIn = () => {
    router.push(
      toHref(
        appendTabFrom(
          `${basePath}/${eventId}/schedule/${scheduleId}/detail/${item.id}/checkin`,
          tabFrom
        )
      )
    )
  }

  const handleNavigateOption = () => {
    const optionScheduleNo = item.optionSet?.optionScheduleNo
    if (optionScheduleNo == null) return
    router.push(
      toHref(
        appendTabFrom(
          `${basePath}/${eventId}/schedule/${scheduleId}/option/${optionScheduleNo}`,
          tabFrom
        )
      )
    )
  }

  const handleNavigateDetail = () => {
    router.push(
      toHref(
        appendTabFrom(`${basePath}/${eventId}/schedule/${scheduleId}/detail/${item.id}`, tabFrom)
      )
    )
  }

  return (
    <View className="flex-row gap-4">
      {/* 번호 */}
      {!line && (
        <View className="flex-col gap-3">
          <View
            className={cn(
              'h-8 min-h-8 w-8 min-w-8 items-center justify-center rounded-full bg-point-navy',
              isPast && 'bg-input',
              (isCancelled || showCancelMarker) && 'bg-disabled'
            )}
          >
            {showCancelMarker ? (
              <IconCancel width={16} height={16} />
            ) : (
              <Text variant="body-6" className="text-white">
                {circleNumber}
              </Text>
            )}
          </View>
          <View className="mx-4 w-0.5 flex-1 bg-line" />
        </View>
      )}

      {/* 내용 */}
      <View className={cn('flex-1', line && 'rounded-2xl border border-input p-5')}>
        {/* 시간 & 옵션 */}
        {!line && (
          <View className="flex-row items-center justify-between">
            <Text
              variant="m-8"
              className={cn(
                (isPast || isCancelled) && 'text-gray-1',
                isCancelled && 'line-through'
              )}
            >
              {item.startTime}~{item.endTime}
            </Text>
            {/* optionNum 은 mapServerScheduleToLocal 등에서 아직 0 고정 — 서버 연동 전까지 아래 블록은 렌더되지 않음 */}
            {item.optionNum > 0 &&
              (isOperator ? (
                <Pressable
                  onPress={handleNavigateOption}
                  className="flex-row items-center"
                  accessibilityRole="button"
                  accessibilityLabel="옵션일정 보기"
                >
                  <Text
                    variant="m-10"
                    className={cn('text-gray-3', (isPast || isCancelled) && 'text-gray-1')}
                  >
                    옵션일정
                  </Text>
                  <Text variant="m-9" className="ml-1 text-primary underline underline-offset-2">
                    {item.optionNum}
                  </Text>
                </Pressable>
              ) : (
                <View className="flex-row items-center">
                  <Text
                    variant="m-10"
                    className={cn('text-gray-3', (isPast || isCancelled) && 'text-gray-1')}
                  >
                    옵션일정
                  </Text>
                  <Text
                    variant="m-9"
                    className={cn('ml-1 text-gray-2', (isPast || isCancelled) && 'text-gray-1')}
                  >
                    {item.optionNum}
                  </Text>
                </View>
              ))}
          </View>
        )}

        {isOptionRow ? (
          <>
            {/* 일정명 (OPTION — scheduleName) */}
            <View className="mt-3 flex-row items-center">
              {isCancelled && (
                <Badge variant="disabled" className="mr-3">
                  취소
                </Badge>
              )}
              <Text
                variant="m-6"
                className={cn(
                  'flex-1',
                  (isPast || isCancelled) && 'text-gray-1',
                  isCancelled && 'line-through'
                )}
              >
                {item.title}
              </Text>
            </View>

            {/* 옵션 itemList × detailList 펼침 — 각 sub-item 은 좌측 vertical line 으로 부모 타임라인과 시각적으로 분리 */}
            <View className="mt-4 gap-5">
              {activeOptionItems.flatMap((opt) =>
                (opt.detailList ?? []).map((d) => (
                  <OptionDetailSubItem
                    key={`${opt.optionScheduleItemNo}-${d.optionScheduleDetailNo}`}
                    detail={d}
                    isPast={isPast}
                    isOperator={isOperator}
                    onPressDetail={() => {
                      router.push(
                        toHref(
                          appendTabFrom(
                            `${basePath}/${eventId}/schedule/${scheduleId}/detail/${d.optionScheduleDetailNo}`,
                            tabFrom
                          )
                        )
                      )
                    }}
                  />
                ))
              )}
            </View>
          </>
        ) : (
          <>
            {/* 일정 유형 */}
            <ScheduleTag type={item.type} className="mt-3" />

            {/* 일정명 */}
            <View className="mt-3 flex-row items-center">
              {isCancelled && (
                <Badge variant="disabled" className="mr-3">
                  취소
                </Badge>
              )}
              <Text
                variant="m-6"
                className={cn(
                  'flex-1',
                  (isPast || isCancelled) && 'text-gray-1',
                  isCancelled && 'line-through'
                )}
              >
                {item.title}
              </Text>
            </View>

            {/* 위치 & 인원 — label-value 우측 정렬 (OPTION sub-item 과 동일 패턴) */}
            <View className="mt-3 gap-2">
              {line && (
                <LabelValueRow
                  label="시간"
                  value={`${item.startTime} - ${item.endTime}`}
                  isPast={isPast || isCancelled}
                  valueClassName={cn(isCancelled && 'line-through')}
                />
              )}
              {item.type === 'move' ? (
                <>
                  {item.departure.length > 0 && (
                    <LabelValueRow
                      label="출발지"
                      value={item.departure}
                      isPast={isPast || isCancelled}
                      valueClassName={cn(isCancelled && 'line-through')}
                    />
                  )}
                  {item.destination.length > 0 && (
                    <LabelValueRow
                      label="도착지"
                      value={item.destination}
                      isPast={isPast || isCancelled}
                      valueClassName={cn(isCancelled && 'line-through')}
                    />
                  )}
                </>
              ) : (
                item.location.length > 0 && (
                  <LabelValueRow
                    label="장소"
                    value={item.location}
                    isPast={isPast || isCancelled}
                    valueClassName={cn(isCancelled && 'line-through')}
                  />
                )
              )}
              {!isCancelled && isOperator && (
                <Pressable
                  className="flex-row items-start justify-between gap-3"
                  onPress={handleOpenCheckIn}
                  accessibilityRole="button"
                  accessibilityLabel="인원 체크 보기"
                >
                  <Text variant="m-8" className={cn('text-gray-2', isPast && 'text-gray-1')}>
                    인원
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Text
                      variant="m-7"
                      className={cn(
                        'text-primary underline underline-offset-2',
                        isPast && 'text-gray-1'
                      )}
                    >
                      {item.peopleNum}명
                    </Text>
                    <Text variant="m-8" className={cn('text-gray-3', isPast && 'text-gray-1')}>
                      {'>'}
                    </Text>
                  </View>
                </Pressable>
              )}
            </View>

            {/* 버튼 */}
            {!item.isCancel && (
              <>
                <View className="mt-6 flex-row gap-2">
                  {isOperator && item.adminNoti.length > 0 && (
                    <Button
                      variant="muted"
                      className="flex-1"
                      onPress={() => setOpenAdminPop(true)}
                    >
                      운영자 공지
                    </Button>
                  )}
                  {item.eventNoti.length > 0 && (
                    <Button
                      variant="muted"
                      className="flex-1"
                      onPress={() => setOpenEventPop(true)}
                    >
                      일정 공지
                    </Button>
                  )}
                </View>
                <Button variant="muted" className="mt-2 w-full" onPress={handleNavigateDetail}>
                  상세 보기
                </Button>
              </>
            )}
          </>
        )}
      </View>

      {/* 운영자 공지 · 일정 공지 바텀 시트 (shared/components 단일 출처) */}
      <NoticeBottomSheet
        open={openAdminPop}
        onOpenChange={setOpenAdminPop}
        variant="operator"
        content={item.adminNoti}
      />
      <NoticeBottomSheet
        open={openEventPop}
        onOpenChange={setOpenEventPop}
        variant="schedule"
        content={item.eventNoti}
      />
    </View>
  )
}

ScheduleCard.displayName = 'ScheduleCard'
