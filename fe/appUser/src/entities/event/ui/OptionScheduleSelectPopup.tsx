import IconTooltipGray2 from '@assets/images/common/icon_tooltip_gray2.svg'
import ImgLaterGuide from '@assets/images/common/img_event_tab.png'
import IconBack from '@assets/images/icons/icon_back.svg'
import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import IconToday from '@assets/images/icons/icon_today.svg'
import React, { useEffect, useState } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import type {
  OptionScheduleSelectData,
  OptionScheduleSelectDetail,
  OptionScheduleSelectItem,
} from '@/entities/event/optionScheduleSelect'
import { toScheduleTagType } from '@/entities/event/scheduleMapper'
import { AppImage } from '@/shared/components/app-image'
import {
  formatHHMM,
  formatYYYYMMDDHHMMTime,
  formatYYYYMMDDKoreanShort,
  formatYYYYMMDDKoreanWithDay,
} from '@/shared/lib/format'
import { haptic } from '@/shared/lib/haptic'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

export interface OptionScheduleSelectPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 정규화된 옵션일정 데이터 (없으면 렌더 안 함) */
  data: OptionScheduleSelectData | null
  /** 기존 선택 항목 (변경 모드). 미선택은 생략/0 */
  selectedItemNo?: number
  /** 선택 제출 진행 중 (버튼 로딩) */
  submitting?: boolean
  /** 선택 완료 → 선택한 optionScheduleItemNo */
  onConfirm: (optionScheduleItemNo: number) => void
}

/** YYYYMMDDHHmm × 2 → "HH:MM - HH:MM" */
const formatTimeRange = (start: string, end: string): string => {
  const s = formatYYYYMMDDHHMMTime(start)
  const e = formatYYYYMMDDHHMMTime(end)
  if (!s && !e) return ''
  return `${s} - ${e}`
}

// ---------------------------------------------------------------------------
// 옵션 카드
// ---------------------------------------------------------------------------

interface OptionScheduleCardProps {
  item: OptionScheduleSelectItem
  index: number
  selected: boolean
  onSelect: () => void
  onViewSchedule: () => void
}

const OptionScheduleCard = ({
  item,
  index,
  selected,
  onSelect,
  onViewSchedule,
}: OptionScheduleCardProps) => {
  const isCancelled = item.cancelYn === 'Y'
  const isNoLimit = item.maxParticipantCount === 0
  const isFull = !isNoLimit && item.currentParticipantCount >= item.maxParticipantCount
  const disabled = isCancelled || isFull

  return (
    <Pressable
      onPress={() => {
        if (disabled) return
        onSelect()
      }}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={`옵션 ${index + 1}: ${item.itemName}`}
      className={cn(
        'w-full px-6 py-5 border rounded-card',
        !disabled && selected ? 'border-2 border-primary' : 'border-input',
        isFull && 'opacity-60',
      )}
    >
      {/* 옵션 N */}
      <View className="flex-row">
        <Badge variant="primary">{`옵션 ${index + 1}`}</Badge>
      </View>

      {/* 제목 (+ 취소/마감 뱃지) */}
      {isCancelled || isFull ? (
        <View className="flex-row items-center gap-3 mt-2">
          <Badge variant="disabled">{isCancelled ? '취소' : '마감'}</Badge>
          <Text
            variant="m-4"
            className={cn('text-foreground', isCancelled && 'text-gray-1 line-through')}
          >
            {item.itemName}
          </Text>
        </View>
      ) : (
        <Text variant="m-4" className="text-foreground mt-2">
          {item.itemName}
        </Text>
      )}

      {/* 시간 / 정원 */}
      <View className="mt-2 gap-1">
        <View className="flex-row gap-4">
          <Text
            variant="m-7"
            className={cn('w-12 text-gray-2', isCancelled && 'text-gray-1 line-through')}
          >
            시간
          </Text>
          <Text
            variant="m-7"
            className={cn('flex-1 text-right text-gray-3', isCancelled && 'text-gray-1 line-through')}
          >
            {formatTimeRange(item.startDatetime, item.endDatetime)}
          </Text>
        </View>
        <View className="flex-row gap-4">
          <Text
            variant="m-7"
            className={cn('w-12 text-gray-2', isCancelled && 'text-gray-1 line-through')}
          >
            정원
          </Text>
          {isNoLimit ? (
            <Text variant="m-7" className="flex-1 text-right text-gray-3">
              제한없음
            </Text>
          ) : (
            <View className="flex-1 flex-row justify-end">
              <Text
                variant="m-6"
                className={cn(
                  isCancelled ? 'text-gray-1 line-through' : isFull ? 'text-gray-3' : 'text-danger',
                )}
              >
                {item.currentParticipantCount}
              </Text>
              <Text
                variant="m-7"
                className={cn(isCancelled ? 'text-gray-1 line-through' : 'text-gray-3')}
              >
                /{item.maxParticipantCount}명
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 일정보기 (취소 제외) */}
      {!isCancelled && (
        <Button
          variant="muted"
          size="default"
          className="w-full mt-5"
          onPress={onViewSchedule}
          accessibilityLabel={`${item.itemName} 일정보기`}
        >
          일정보기
        </Button>
      )}
    </Pressable>
  )
}

OptionScheduleCard.displayName = 'OptionScheduleCard'

// ---------------------------------------------------------------------------
// 옵션 항목 세부 일정 상세 (일정보기) — 같은 Modal 안의 전체화면 오버레이
// ---------------------------------------------------------------------------

interface DetailRowProps {
  label: string
  value: string
}

const DetailRow = ({ label, value }: DetailRowProps) => (
  <View className="flex-row justify-between gap-4">
    <Text variant="m-7" className="text-gray-2">
      {label}
    </Text>
    <Text variant="m-7" className="flex-1 text-right text-gray-3">
      {value}
    </Text>
  </View>
)

DetailRow.displayName = 'DetailRow'

const OptionDetailTimelineRow = ({ detail }: { detail: OptionScheduleSelectDetail }) => {
  const tagType = toScheduleTagType(detail.scheduleType)
  const isMove = tagType === 'move'

  return (
    <View className="flex-row gap-3">
      {/* 타임라인 라인 */}
      <View className="w-0.5 self-stretch rounded-full bg-input" />
      <View className="flex-1 pb-2">
        <View className="flex-row">
          <ScheduleTag type={tagType} />
        </View>
        <Text variant="m-4" className="text-foreground mt-2">
          {formatTimeRange(detail.startDatetime, detail.endDatetime)}
        </Text>
        <View className="mt-2 gap-1">
          {isMove ? (
            <>
              <DetailRow label="출발지" value={detail.departurePlaceName} />
              <DetailRow label="도착지" value={detail.arrivalPlaceName} />
              {detail.boardingDeadlineTime ? (
                <DetailRow
                  label="탑승 마감시간"
                  value={formatHHMM(detail.boardingDeadlineTime)}
                />
              ) : null}
            </>
          ) : (
            <DetailRow label="장소" value={detail.departurePlaceName} />
          )}
        </View>
      </View>
    </View>
  )
}

OptionDetailTimelineRow.displayName = 'OptionDetailTimelineRow'

interface OptionScheduleDetailViewProps {
  item: OptionScheduleSelectItem
  index: number
  onBack: () => void
}

const OptionScheduleDetailView = ({ item, index, onBack }: OptionScheduleDetailViewProps) => {
  const isNoLimit = item.maxParticipantCount === 0
  const isFull = !isNoLimit && item.currentParticipantCount >= item.maxParticipantCount

  return (
    <View className="absolute inset-0 bg-background">
      <SafeAreaView className="flex-1">
        {/* 헤더 */}
        <View className="flex-row items-center gap-4 px-6 h-16">
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="뒤로"
            className="w-6 h-6 items-center justify-center"
          >
            <IconBack width={24} height={24} />
          </Pressable>
          <Text variant="m-3" className="flex-1 text-foreground">
            옵션일정 선택하기
          </Text>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="px-6 pt-6 pb-10">
            {/* 옵션 N + 제목 */}
            <View className="flex-row">
              <Badge variant="primary">{`옵션 ${index + 1}`}</Badge>
            </View>
            <Text variant="m-2" className="text-foreground mt-2">
              {item.itemName}
            </Text>

            {/* 시간 / 정원 */}
            <View className="mt-4 gap-1">
              <DetailRow label="시간" value={formatTimeRange(item.startDatetime, item.endDatetime)} />
              <View className="flex-row justify-between gap-4">
                <Text variant="m-7" className="text-gray-2">
                  정원
                </Text>
                {isNoLimit ? (
                  <Text variant="m-7" className="flex-1 text-right text-gray-3">
                    제한없음
                  </Text>
                ) : (
                  <View className="flex-1 flex-row justify-end">
                    <Text variant="m-6" className={cn(isFull ? 'text-gray-3' : 'text-danger')}>
                      {item.currentParticipantCount}
                    </Text>
                    <Text variant="m-7" className="text-gray-3">
                      /{item.maxParticipantCount}명
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* 세부 일정 타임라인 */}
            <View className="mt-8 gap-4">
              {item.detailList.map((detail) => (
                <OptionDetailTimelineRow key={detail.optionScheduleDetailNo} detail={detail} />
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}

OptionScheduleDetailView.displayName = 'OptionScheduleDetailView'

// ---------------------------------------------------------------------------
// 옵션 일정 선택 팝업 (공유)
//
// raw RN <Modal> 1개 + 내부 absolute 오버레이(나중에 시트 · 닫기 확인 알림 · 일정보기 상세).
// iOS 는 이미 떠 있는 RN Modal 위에 또 다른 Modal 을 띄우지 못하므로(한 번에 모달 1개),
// 부가 화면을 별도 Modal 이 아니라 같은 Modal 안의 absolute View 로 렌더해 정상 스택시킨다.
// ---------------------------------------------------------------------------

const normalizeSelected = (no?: number): number | null => (no && no > 0 ? no : null)

/**
 * 옵션 일정 선택 공유 팝업 — 로그인 Step5 / 행사 상세 변경·선택 양쪽이 데이터·콜백만 주입해 사용.
 */
export const OptionScheduleSelectPopup = ({
  open,
  onOpenChange,
  data,
  selectedItemNo,
  submitting = false,
  onConfirm,
}: OptionScheduleSelectPopupProps) => {
  const [value, setValue] = useState<number | null>(() => normalizeSelected(selectedItemNo))
  const [check, setCheck] = useState(false)
  const [openLater, setOpenLater] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [detailTarget, setDetailTarget] = useState<{
    item: OptionScheduleSelectItem
    index: number
  } | null>(null)

  useEffect(() => {
    if (open) {
      setValue(normalizeSelected(selectedItemNo))
      setCheck(false)
      setOpenLater(false)
      setConfirmClose(false)
      setDetailTarget(null)
    }
  }, [open, selectedItemNo])

  if (!data) return null

  const handleSelect = (itemNo: number) => {
    haptic.press()
    setValue(itemNo)
  }

  const handleViewSchedule = (item: OptionScheduleSelectItem, index: number) => {
    haptic.press()
    setDetailTarget({ item, index })
  }

  const handleConfirm = () => {
    if (value == null) return
    haptic.success()
    onConfirm(value)
  }

  const handleRequestClose = () => {
    haptic.press()
    setConfirmClose(true)
  }

  const handleLeaveLater = () => {
    setConfirmClose(false)
    onOpenChange(false)
  }

  const dateHeader = formatYYYYMMDDKoreanWithDay(data.eventDate, { weekday: 'long' })
  const deadlineLabel = formatYYYYMMDDKoreanWithDay(data.registrationDeadlineDate, {
    weekday: 'long',
  })
  const hasNotice = !!data.guideMessage
  const confirmDisabled = value == null || (hasNotice && !check) || submitting

  return (
    <Modal
      visible={open}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      {/* iOS RN <Modal> 은 루트 SafeAreaProvider context 가 전파되지 않아 Modal 안에서 재마운트 */}
      <SafeAreaProvider>
        <View className="flex-1 bg-background">
          <SafeAreaView className="flex-1">
            {/* 헤더 */}
            <View className="flex-row items-center gap-4 px-6 h-16">
              <Pressable
                onPress={handleRequestClose}
                accessibilityRole="button"
                accessibilityLabel="닫기"
                className="w-6 h-6 items-center justify-center"
              >
                <IconCancelBlack width={24} height={24} />
              </Pressable>
              <Text variant="m-3" className="flex-1 text-foreground">
                옵션일정 선택하기
              </Text>
            </View>

            {/* 본문 */}
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              <View className="px-6 pt-10 pb-4">
                {/* 헤더 텍스트 */}
                <Text variant="m-1" className="text-foreground">
                  <Text variant="m-1" className="text-primary">
                    {dateHeader}
                    {'\n'}
                  </Text>
                  {data.optionScheduleName}
                  {'\n'}
                  옵션 일정을 선택해 주세요 <Text variant="m-8">(택 1)</Text>
                </Text>

                {/* 선택 마감일 */}
                <View className="flex-row items-center px-5 py-2 bg-primary-10 rounded-md mt-6">
                  <IconToday width={20} height={20} />
                  <Text variant="m-8" className="text-foreground ml-2">
                    선택 마감일
                  </Text>
                  <Text variant="m-7" className="text-foreground ml-4">
                    {deadlineLabel}
                  </Text>
                </View>

                {/* 옵션 목록 */}
                <View className="gap-3 mt-12">
                  {data.itemList.map((item, index) => (
                    <OptionScheduleCard
                      key={item.optionScheduleItemNo}
                      item={item}
                      index={index}
                      selected={value === item.optionScheduleItemNo}
                      onSelect={() => handleSelect(item.optionScheduleItemNo)}
                      onViewSchedule={() => handleViewSchedule(item, index)}
                    />
                  ))}
                </View>

                {/* 자동 지정 안내 */}
                <View className="flex-row gap-1 mt-4">
                  <IconTooltipGray2 width={24} height={24} />
                  <Text variant="m-11" className="text-gray-3 flex-1">
                    선택 마감일까지 미응답 시,{' '}
                    <Text variant="m-9" className="text-danger">
                      관리자선택
                    </Text>
                    으로 자동 지정됩니다.
                  </Text>
                </View>

                {/* 안내사항 + 동의 (안내문이 있을 때만) */}
                {hasNotice && (
                  <>
                    <View className="mt-12">
                      <Text variant="m-4" className="text-foreground">
                        안내사항을 꼭 확인해 주세요
                      </Text>
                      <View className="px-6 py-5 bg-disabled rounded-lg mt-4">
                        <Text variant="m-8" className="text-gray-3">
                          {data.guideMessage}
                        </Text>
                      </View>
                    </View>

                    <View className="mt-4">
                      <Checkbox
                        checked={check}
                        onValueChange={setCheck}
                        label={
                          <Text variant="body-5" className="text-gray-3">
                            [필수] 위 내용을 확인했으며 동의합니다.
                          </Text>
                        }
                        accessibilityLabel="필수 동의: 위 내용을 확인했으며 동의합니다"
                      />
                    </View>
                  </>
                )}

                {/* 나중에 선택 링크 — 위 40 / 아래 60 (60은 표준 스케일 밖이라 style) */}
                <Pressable
                  className="items-center mt-10"
                  style={{ marginBottom: 60 }}
                  onPress={() => setOpenLater(true)}
                  accessibilityRole="button"
                  accessibilityLabel="나중에 선택하면 안되나요?"
                >
                  <Text variant="body-4" className="text-gray-2 underline underline-offset-2">
                    나중에 선택하면 안되나요?
                  </Text>
                </Pressable>
              </View>
            </ScrollView>

            {/* 선택 완료 (gradient, full-bleed) */}
            <Button
              variant="gradient"
              size="lg"
              className="w-full rounded-none"
              disabled={confirmDisabled}
              loading={submitting}
              onPress={handleConfirm}
              accessibilityLabel="선택 완료"
            >
              선택 완료
            </Button>
          </SafeAreaView>

          {/* === 내부 오버레이 (같은 Modal 안 → 정상 스택) === */}

          {/* 나중에 안내 시트 */}
          {openLater && (
            <View className="absolute inset-0">
              <Pressable
                className="absolute inset-0 bg-black/40"
                onPress={() => setOpenLater(false)}
                accessibilityRole="button"
                accessibilityLabel="안내 닫기"
              />
              <View className="absolute bottom-0 left-0 right-0 bg-background rounded-t-xl overflow-hidden">
                <SafeAreaView edges={['bottom']}>
                  {/* 헤더 */}
                  <View className="flex-row items-center justify-between px-6 py-4">
                    <Text variant="m-4" className="flex-1 text-foreground">
                      나중에 선택하면 안되나요?
                    </Text>
                    <Pressable
                      onPress={() => setOpenLater(false)}
                      accessibilityRole="button"
                      accessibilityLabel="닫기"
                      className="w-6 h-6 items-center justify-center"
                    >
                      <IconCancelBlack width={24} height={24} />
                    </Pressable>
                  </View>

                  {/* 본문 */}
                  <View className="px-6">
                    <View className="items-center">
                      <AppImage
                        source={ImgLaterGuide}
                        style={{ width: '100%', height: 120 }}
                        contentFit="contain"
                      />
                    </View>
                    <Text variant="m-8" className="text-gray-4 mt-6">
                      답변 마감일 전까지{' '}
                      <Text variant="m-6" className="text-gray-4">
                        [행사 → 준비 중 행사]
                      </Text>
                      {' 에서 편하게 선택하실 수 있어요. 단, 마감일 이내 미응답하실 경우 자동으로 '}
                      <Text variant="m-6" className="text-gray-4">
                        관리자가 선택한 일정
                      </Text>
                      {'으로 지정되는 점 꼭 기억해 주세요.'}
                    </Text>
                  </View>

                  {/* 확인 (gradient) */}
                  <View className="px-6 pt-8 pb-4">
                    <Button
                      variant="gradient"
                      size="lg"
                      className="w-full"
                      onPress={() => setOpenLater(false)}
                    >
                      확인
                    </Button>
                  </View>
                </SafeAreaView>
              </View>
            </View>
          )}

          {/* 닫기 확인 알림 */}
          {confirmClose && (
            <View className="absolute inset-0 items-center justify-center px-6">
              <Pressable
                className="absolute inset-0 bg-black/40"
                onPress={() => setConfirmClose(false)}
                accessibilityRole="button"
                accessibilityLabel="알림 닫기"
              />
              <View className="w-full bg-background rounded-xl overflow-hidden">
                <View className="p-6 pb-0 items-center">
                  <Text variant="m-4" className="text-foreground text-center">
                    나중에 답변주셔도 돼요.
                  </Text>
                  <Text variant="m-8" className="text-gray-3 text-center mt-2">
                    {`선택 마감일(${formatYYYYMMDDKoreanShort(data.registrationDeadlineDate)}) 전까지\n행사 → 준비중 행사에서\n옵션 일정을 다시 선택할 수 있어요.`}
                  </Text>
                </View>
                <View className="flex-row gap-2 p-5 pt-6">
                  <Button
                    variant="common"
                    size="lg"
                    className="flex-1"
                    onPress={() => setConfirmClose(false)}
                  >
                    지금 할게요
                  </Button>
                  <Button variant="gradient" size="lg" className="flex-1" onPress={handleLeaveLater}>
                    나중에 할게요
                  </Button>
                </View>
              </View>
            </View>
          )}

          {/* 일정보기 — 선택 항목 세부 일정 (전체화면 오버레이) */}
          {detailTarget && (
            <OptionScheduleDetailView
              item={detailTarget.item}
              index={detailTarget.index}
              onBack={() => setDetailTarget(null)}
            />
          )}
        </View>
      </SafeAreaProvider>
    </Modal>
  )
}

OptionScheduleSelectPopup.displayName = 'OptionScheduleSelectPopup'
