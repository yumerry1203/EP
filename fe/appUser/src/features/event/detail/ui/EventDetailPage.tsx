import IconScheduleTotal from '@assets/images/common/icon_schedule_total.svg'
import IconBack from '@assets/images/icons/icon_back.svg'
import IconEventParticipation from '@assets/images/icons/icon_event_participation.svg'
import IconLocation from '@assets/images/icons/icon_location.svg'
import IconTime from '@assets/images/icons/icon_time.svg'
import IconRoomOff from '@assets/images/icons/room_off.svg'
import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { EventGuideInquiryBanner } from '@/entities/event/ui/EventGuideInquiryBanner'
import { EventGuideInquiryModal } from '@/entities/event/ui/EventGuideInquiryModal'
import { useEventExtras } from '@/entities/event/useEventExtras'
import { useEventDetailPage } from '@/features/event/detail/useEventDetailPage'
import { useUpdateMyUniform } from '@/features/event/detail/useUpdateMyUniform'
import { useUpdateScheduleOption } from '@/features/event/detail/useUpdateScheduleOption'
import { EVENT_DETAIL_PRECAUTIONS } from '@/features/event/event-detail.constants'
import {
  choiceValueFromStoredOption,
  labelFromChoiceValue,
} from '@/features/event/optionChoice.utils'
import type { Option } from '@/features/event/types'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { colors, shadows } from '@/shared/config/theme'
import { useFloatingAnchor } from '@/shared/hooks/useFloatingAnchor'
import { formatScheduleDeadlineLabel } from '@/shared/lib/format'
import { haptic } from '@/shared/lib/haptic'
import { Badge } from '@/shared/ui/badge'
import { FloatingAnchorButton } from '@/shared/ui/floating-anchor-button'
import { Text } from '@/shared/ui/text'

import { AttendanceResponseCard } from './AttendanceResponseCard'
import { EventDetailOptionPopup } from './EventDetailOptionPopup'
import { EventDetailOptionSheet } from './EventDetailOptionSheet'
import { OptionCard } from './OptionCard'

interface EventDetailPageProps {
  id: string
}

/**
 * 행사 상세 페이지 컴포넌트
 */
/** 단체복 선택지가 없을 때 바텀시트용 기본값 */
const DEFAULT_UNIFORM_CHOICES = [{ value: '', label: '선택 없음' }]

type SheetTarget = { kind: 'uniform'; index: number }

export const EventDetailPage = ({ id }: EventDetailPageProps) => {
  const [sheet, setSheet] = useState<SheetTarget | null>(null)
  const [roomSheetOpen, setRoomSheetOpen] = useState(false)
  const [guideSheetOpen, setGuideSheetOpen] = useState(false)
  const [optionPopupOpen, setOptionPopupOpen] = useState(false)
  const [optionPopupSet, setOptionPopupSet] = useState<EventOptionScheduleSetListItem | null>(null)
  const [optionPopupSelectedItemNo, setOptionPopupSelectedItemNo] = useState(0)
  const [uniformChoiceValues, setUniformChoiceValues] = useState<string[]>([])
  const [scheduleChoiceValues, setScheduleChoiceValues] = useState<string[]>([])

  const {
    event,
    isLoading,
    isError,
    status,
    submitParticipationStatus,
    handleChangeStatus,
    isAcceptPending,
    isRejectPending,
    navigateToScheduleDetail,
    navigateToTransport,
    userName,
    userClientNo,
    userCode,
  } = useEventDetailPage(id)

  // 알림 딥링크 popup 파라미터 — 진입 후 1회 자동 처리 (객실 배정 알림=ROOM 바텀시트 / 교통 배정 알림=TRANSPORT 페이지)
  const { popup } = useLocalSearchParams<{ popup?: string }>()
  const popupHandledRef = useRef(false)
  useEffect(() => {
    if (popupHandledRef.current || !popup) return
    popupHandledRef.current = true
    if (popup === 'ROOM') setRoomSheetOpen(true)
    else if (popup === 'TRANSPORT') navigateToTransport()
  }, [popup, navigateToTransport])

  const {
    uniformRows: uniformRowsApi,
    scheduleRows: scheduleRowsApi,
    optionSets,
    roomInfo,
    hasRoomAssignment,
    isLoadingExtras,
  } = useEventExtras(id, event?.eventNo, userClientNo, userCode, {
    lazy: status !== 'accepted',
  })

  const updateUniformMutation = useUpdateMyUniform(id, userClientNo, userCode)

  const updateScheduleOptionMutation = useUpdateScheduleOption(id)

  useEffect(() => {
    setUniformChoiceValues(
      uniformRowsApi.map((row) =>
        choiceValueFromStoredOption(row, row.choices ?? DEFAULT_UNIFORM_CHOICES)
      )
    )
  }, [uniformRowsApi])

  useEffect(() => {
    setScheduleChoiceValues(
      scheduleRowsApi.map((row) => choiceValueFromStoredOption(row, row.choices ?? []))
    )
  }, [scheduleRowsApi])

  const uniformRows: Option[] = useMemo(() => {
    return uniformRowsApi.map((row, i) => {
      const choices = row.choices?.length ? row.choices : DEFAULT_UNIFORM_CHOICES
      const v = uniformChoiceValues[i] ?? ''
      return { ...row, option: labelFromChoiceValue(choices, v) }
    })
  }, [uniformRowsApi, uniformChoiceValues])

  const scheduleRows: Option[] = useMemo(() => {
    return scheduleRowsApi.map((row, i) => {
      const choices = row.choices ?? []
      const v = scheduleChoiceValues[i] ?? ''
      return { ...row, option: labelFromChoiceValue(choices, v) }
    })
  }, [scheduleRowsApi, scheduleChoiceValues])

  const {
    scrollViewRef,
    visible: showFloatButton,
    handleScroll,
    setAnchorY,
    scrollToAnchor,
  } = useFloatingAnchor()

  const showFloatingSection = status === 'accepted'

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background" edges={['bottom']}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    )
  }

  if (isError || !event) {
    return (
      <View className="flex-1 bg-background">
        <View className="p-1.5">
          <Text variant="m-8" className="text-foreground">
            {isError ? '행사 정보를 불러오지 못했습니다.' : '존재하지 않는 행사입니다.'}
          </Text>
        </View>
      </View>
    )
  }
  const guideBody = event.eventDescription?.trim() ?? ''
  const inquiryList = event.staffContactList ?? []
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        bounces={false}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="p-6 pb-4">
          <Text variant="title-3" className="text-foreground">
            {event.name}
          </Text>
          <View className="mt-4 gap-1">
            <View className="flex-row items-center gap-2">
              <IconTime width={16} height={16} />
              <Text variant="m-7" className="w-12 text-gray-2">
                시간
              </Text>
              <Text variant="m-8" className="text-gray-3">
                {event.schedule}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <IconLocation width={16} height={16} />
              <Text variant="m-7" className="w-12 text-gray-2">
                장소
              </Text>
              <Text variant="m-8" className="text-gray-3">
                {event.location}
              </Text>
            </View>
          </View>

          {/* 행사 일정 보기 — 참가 미정(pending)·참가(accepted) 시 노출. declined 만 숨김.
             getEvent 응답엔 scheduleShareYn(isScheduleShared) 이 없어 참가 상태로만 게이팅한다. */}
          {status !== 'declined' && (
            <Pressable
              className="mt-6 flex-row items-center justify-between rounded-card border border-line bg-background px-5 py-5"
              style={shadows.card}
              onPress={() => navigateToScheduleDetail()}
              accessibilityRole="button"
              accessibilityLabel="행사 일정 보기"
            >
              <View className="flex-row items-center gap-2">
                <IconScheduleTotal width={48} height={48} />
                <View>
                  <Text variant="m-6" className="text-foreground">
                    행사 일정 보기
                  </Text>
                  <Text variant="m-11" className="text-gray-3">
                    참석하는 행사일정을 확인하세요
                  </Text>
                </View>
              </View>
              <IconBack width={16} height={16} style={{ transform: [{ rotate: '180deg' }] }} />
            </Pressable>
          )}

          <AttendanceResponseCard
            name={userName ?? ''}
            status={status}
            deadlineLabel={
              event.eventDeadlineDate
                ? formatScheduleDeadlineLabel(event.eventDeadlineDate)
                : undefined
            }
            loadingAccept={isAcceptPending}
            loadingDecline={isRejectPending}
            onAccept={() => submitParticipationStatus('accepted')}
            onDecline={() => submitParticipationStatus('declined')}
            onChange={handleChangeStatus}
          />
        </View>

        {status === 'accepted' && (guideBody.length > 0 || inquiryList.length > 0) ? (
          <View className="px-6 pb-4">
            <EventGuideInquiryBanner onPress={() => setGuideSheetOpen(true)} />
          </View>
        ) : null}

        {status === 'accepted' && (
          <>
            <View
              onLayout={(e) => setAnchorY(e.nativeEvent.layout.y)}
              className="bg-disabled px-6 py-12"
            >
              {isLoadingExtras ? (
                <View className="items-center py-8">
                  <ActivityIndicator size="small" />
                </View>
              ) : null}

              <Text variant="title-4" className="text-foreground">
                단체복 및 옵션일정
              </Text>

              {uniformRows.length > 0 ? (
                <>
                  <Text variant="m-10" className="mb-3 mt-6 text-gray-2">
                    단체복 사이즈
                  </Text>
                  <View className="gap-2">
                    {uniformRows.map((s, i) => (
                      <OptionCard
                        key={`uniform-${s.title}-${i}`}
                        item={s}
                        onPressSelect={() => {
                          const ch = uniformRowsApi[i]?.choices ?? []
                          if (ch.length === 0) return
                          setSheet({ kind: 'uniform', index: i })
                        }}
                      />
                    ))}
                  </View>
                </>
              ) : null}

              {scheduleRows.length > 0 ? (
                <>
                  <Text variant="m-10" className="mb-3 mt-6 text-gray-2">
                    옵션일정
                  </Text>
                  <View className="gap-2">
                    {scheduleRows.map((opt, i) => (
                      <OptionCard
                        key={`schedule-option-${i}-${opt.title}`}
                        item={opt}
                        onPressSelect={() => {
                          const targetSet = optionSets[i]
                          if (!targetSet || (targetSet.itemList?.length ?? 0) === 0) return
                          setOptionPopupSet(targetSet)
                          setOptionPopupSelectedItemNo(0)
                          setOptionPopupOpen(true)
                        }}
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </View>

            <View className="bg-background px-6 pt-12">
              <Text variant="title-4" className="text-foreground">
                객실 정보
              </Text>
              <Pressable
                className="mt-3 rounded-xl border border-line bg-background p-5"
                onPress={() => {
                  if (!hasRoomAssignment) return
                  haptic.press()
                  setRoomSheetOpen(true)
                }}
                accessibilityRole="button"
                accessibilityLabel="객실 정보 상세 보기"
              >
                <View className="flex-row items-start justify-between gap-3">
                  <Text variant="m-4" className="flex-1 text-foreground">
                    {roomInfo.propertyName ?? '객실'}
                  </Text>
                  <Badge variant="primary" className="shrink-0">
                    {roomInfo.type}
                  </Badge>
                </View>
                <View className="mt-4 gap-1">
                  <View className="flex-row">
                    <Text variant="m-8" className="mr-4 w-20 text-gray-2">
                      객실 번호
                    </Text>
                    <Text variant="m-7" className="text-foreground">
                      {roomInfo.num}
                    </Text>
                  </View>
                  <View className="flex-row">
                    <Text variant="m-8" className="mr-4 w-20 text-gray-2">
                      룸메이트
                    </Text>
                    <Text variant="m-7" className="flex-1 text-foreground">
                      {roomInfo.mate.length > 0
                        ? roomInfo.mate.join(', ')
                        : hasRoomAssignment
                          ? '없음'
                          : '-'}
                    </Text>
                  </View>
                </View>
                {roomInfo.stayScheduleLabel ? (
                  <View className="mt-4 self-stretch rounded-lg bg-disabled px-3 py-2">
                    <Text variant="m-10" className="text-gray-3">
                      {roomInfo.stayScheduleLabel}
                    </Text>
                  </View>
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => {
                  haptic.press()
                  navigateToTransport()
                }}
                className="my-12 flex-row items-center justify-between rounded-xl border border-line bg-background p-5"
                accessibilityRole="button"
                accessibilityLabel="교통 배차 정보 보기"
              >
                <View>
                  <Text variant="title-4" className="text-foreground">
                    교통 수단 정보
                  </Text>
                  <Text variant="m-8" className="mt-1 text-gray-2">
                    교통 수단 정보 보러가기
                  </Text>
                </View>
                <IconBack width={16} height={16} style={{ transform: [{ rotate: '180deg' }] }} />
              </Pressable>
            </View>
            <View className="bg-disabled px-6 pt-12" style={{ paddingBottom: 60 }}>
              <Text variant="title-4" className="text-foreground">
                유의사항
              </Text>
              <View className="mt-3 gap-3">
                {EVENT_DETAIL_PRECAUTIONS.map((line, i) => (
                  <View key={line} className="flex-row gap-2">
                    <Text variant="m-10" className="text-gray-2">
                      {i + 1}.
                    </Text>
                    <Text variant="m-10" className="flex-1 text-gray-2">
                      {line}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {showFloatingSection && (
        <FloatingAnchorButton
          show={showFloatButton}
          onPress={scrollToAnchor}
          label="행사 관련 내용을 확인해보세요"
        />
      )}

      {hasRoomAssignment && (
        <AppBottomSheet
          open={roomSheetOpen}
          onOpenChange={setRoomSheetOpen}
          title="객실 정보"
          dynamicSizing
          onConfirm={() => setRoomSheetOpen(false)}
          confirmText="확인"
        >
          <View className="px-6 pb-6">
            <View className="mb-4 flex-row items-center">
              <Badge variant="primary">{roomInfo.type}</Badge>
            </View>
            <Text variant="m-4" className="text-foreground">
              {roomInfo.propertyName ?? '객실'}
            </Text>
            <View className="mt-5 gap-3">
              <View className="flex-row items-center gap-3">
                <IconRoomOff width={20} height={20} color={colors.pointGray} />
                <Text variant="m-8" className="w-20 text-gray-2">
                  객실 번호
                </Text>
                <Text variant="m-7" className="text-foreground">
                  {roomInfo.num}
                </Text>
              </View>
              <View className="flex-row items-center gap-3">
                <IconEventParticipation width={20} height={20} color={colors.pointGray} />
                <Text variant="m-8" className="w-20 text-gray-2">
                  룸메이트
                </Text>
                <Text variant="m-7" className="flex-1 text-foreground">
                  {roomInfo.mate.length > 0 ? roomInfo.mate.join(', ') : '없음'}
                </Text>
              </View>
            </View>
          </View>
        </AppBottomSheet>
      )}

      {sheet !== null ? (
        <EventDetailOptionSheet
          key={`uniform-${sheet.index}`}
          open
          onOpenChange={(next) => {
            if (!next) setSheet(null)
          }}
          subtitle={uniformRowsApi[sheet.index]?.title ?? ''}
          deadlineDisplay={uniformRowsApi[sheet.index]?.date ?? ''}
          deadlineYmd={uniformRowsApi[sheet.index]?.deadlineYmd ?? ''}
          choices={uniformRowsApi[sheet.index]?.choices ?? DEFAULT_UNIFORM_CHOICES}
          selectedValue={uniformChoiceValues[sheet.index] ?? ''}
          onConfirm={(nextValue) => {
            const optNo = Number(nextValue)
            if (!Number.isNaN(optNo) && optNo > 0) {
              updateUniformMutation.mutate({ eventCode: event.id, optionNo: optNo })
            }
            setUniformChoiceValues((prev) => {
              const n = [...prev]
              n[sheet.index] = nextValue
              return n
            })
            setSheet(null)
          }}
        />
      ) : null}

      <EventDetailOptionPopup
        open={optionPopupOpen}
        onOpenChange={setOptionPopupOpen}
        optionSet={optionPopupSet}
        selectedItemNo={optionPopupSelectedItemNo}
        onConfirm={(optionScheduleCode, optionScheduleItemNo) => {
          updateScheduleOptionMutation.mutate({ optionScheduleCode, optionScheduleItemNo })
        }}
      />

      <EventGuideInquiryModal
        open={guideSheetOpen}
        onOpenChange={setGuideSheetOpen}
        guideBody={guideBody}
        contacts={inquiryList}
      />
    </View>
  )
}

EventDetailPage.displayName = 'EventDetailPage'
