import IconNavArrowDown from '@assets/images/common/icon_nav_arrow_down.svg'
import IconCourseOn from '@assets/images/icons/course.svg'
import IconCourseOff from '@assets/images/icons/course_off.svg'
import IconRoomOn from '@assets/images/icons/room.svg'
import IconRoomOff from '@assets/images/icons/room_off.svg'
import IconTransportOn from '@assets/images/icons/transport.svg'
import IconTransportOff from '@assets/images/icons/transport_off.svg'
import IconUniformOn from '@assets/images/icons/uniform.svg'
import IconUniformOff from '@assets/images/icons/uniform_off.svg'
import * as React from 'react'
import { useState } from 'react'
import { ActivityIndicator, Pressable, View } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import type { Option, RoomInfo } from '@/entities/event/types'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { colors } from '@/shared/config/theme'
import { isDeadlinePassed } from '@/shared/lib/deadline'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Text } from '@/shared/ui/text'

interface ScheduleActionButtonProps {
  className?: string
  /** 부모에서 단체복/객실 조회 결과를 props로 전달 (행사상세: useEventExtras, TODAY: useTodayPage·getToday) */
  uniformRows: Option[]
  roomInfo: RoomInfo
  hasRoomAssignment: boolean
  /**
   * 단체복 옵션 선택 콜백 — features 가 mutation 소유, entities/ui 는 호출만.
   * 호출자 책임: eventNo != null 가드 후 mutate (콜백 시그니처에 eventNo 미포함)
   */
  onUpdateUniform: (optionNo: number) => void
  isUpdatingUniform: boolean
  /** extras 쿼리 로딩 상태 */
  isLoadingExtras?: boolean
  /** 코스 버튼 활성화 여부 — 선택 날짜에 좌표(위경도) 있는 비취소 일정 ≥ 1 */
  hasCourseSchedules?: boolean
  /** 교통 버튼 탭 핸들러 — 소비처(features)에서 라우팅 결정 */
  onPressTransport: () => void
  /** 코스 버튼 탭 핸들러 — 소비처(features)에서 라우팅 결정 */
  onPressCourse?: () => void
}

/** 비활성화 아이콘 색상 — design-token input (#DDDDDD) */
const ICON_COLOR_DISABLED = colors.input

interface ActionButtonItem {
  iconOn: React.FC<SvgProps>
  iconOff: React.FC<SvgProps>
  label: string
  type: 'transport' | 'room' | 'uniform' | 'course'
  enabled: boolean
}

/**
 * 퀵 액션 버튼 (교통 · 객실 · 단체복 · 코스)
 * 라우팅은 소비처(features)에서 onPressTransport / onPressCourse 콜백으로 처리한다.
 */
export const ScheduleActionButton = ({
  className,
  uniformRows,
  roomInfo,
  hasRoomAssignment,
  onUpdateUniform,
  isUpdatingUniform,
  isLoadingExtras,
  hasCourseSchedules,
  onPressTransport,
  onPressCourse,
}: ScheduleActionButtonProps) => {
  const [openType, setOpenType] = useState<null | 'uniform' | 'room'>(null)
  const [uniformSize, setUniformSize] = useState('')
  const [uniformSelectOpen, setUniformSelectOpen] = useState(false)

  const uniformChoices = uniformRows[0]?.choices ?? []
  const uniformTitle = uniformRows[0]?.title ?? '단체복'
  const uniformDeadline = uniformRows[0]?.date ?? ''
  const uniformDeadlineYmd = uniformRows[0]?.deadlineYmd ?? ''

  /** 단체복 접수 마감일이 지났으면 true — 셀렉트·변경 버튼 비활성 + 마감 배지 */
  const uniformDeadlinePassed = !!uniformDeadlineYmd && isDeadlinePassed(uniformDeadlineYmd)

  // 현재 배정된 단체복 optionNo (변경 감지용)
  const currentUniformValue =
    uniformChoices.find((c) => c.label === uniformRows[0]?.option)?.value ?? ''

  // 변경 버튼 비활성 조건: 마감 지남 / 로딩 중 / 미선택 / 현재값과 동일.
  // 마감이 지나면 비활성(회색) — 마감 배지로 사유 표시 (EventDetailOptionSheet 동일 패턴).
  const confirmDisabled =
    uniformDeadlinePassed ||
    (isLoadingExtras ?? false) ||
    isUpdatingUniform ||
    uniformSize.length === 0 ||
    uniformSize === currentUniformValue

  const buttons: ActionButtonItem[] = [
    {
      iconOn: IconTransportOn,
      iconOff: IconTransportOff,
      label: '교통',
      type: 'transport',
      enabled: true,
    },
    {
      iconOn: IconRoomOn,
      iconOff: IconRoomOff,
      label: '객실',
      type: 'room',
      enabled: hasRoomAssignment,
    },
    {
      iconOn: IconUniformOn,
      iconOff: IconUniformOff,
      label: '단체복',
      type: 'uniform',
      enabled: uniformChoices.length > 0,
    },
    {
      iconOn: IconCourseOn,
      iconOff: IconCourseOff,
      label: '코스',
      type: 'course',
      // 좌표 있는 일정 ≥ 1 이면 활성 (isScheduleShared 는 getToday/getEvent 미제공이라 게이트 제거)
      enabled: hasCourseSchedules ?? false,
    },
  ]

  // 단체복 시트가 닫힐 때 드롭다운 상태 리셋
  const handleUniformSheetOpenChange = (open: boolean) => {
    if (!open) {
      setOpenType(null)
      setUniformSelectOpen(false)
    }
  }

  // 선택된 옵션의 라벨
  const selectedLabel = uniformChoices.find((c) => c.value === uniformSize)?.label ?? ''

  return (
    <>
      <View
        className={cn(
          'flex-row items-center justify-between rounded-md border border-input',
          className
        )}
      >
        {buttons.map((item, idx) => (
          <React.Fragment key={item.type}>
            <Pressable
              className="flex-1 items-center gap-1 py-4"
              onPress={() => {
                if (item.enabled && item.type === 'transport') {
                  onPressTransport()
                  return
                }
                if (item.enabled && item.type === 'course') {
                  onPressCourse?.()
                  return
                }
                if (item.enabled && item.type === 'uniform') {
                  const v =
                    uniformChoices.find((c) => c.label === uniformRows[0]?.option)?.value ?? ''
                  setUniformSize(v)
                  setUniformSelectOpen(false)
                  setOpenType('uniform')
                  return
                }
                if (item.enabled && item.type === 'room') {
                  setOpenType('room')
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ disabled: !item.enabled }}
            >
              {item.enabled ? (
                <item.iconOn width={20} height={20} />
              ) : (
                <item.iconOff width={20} height={20} color={ICON_COLOR_DISABLED} />
              )}
              <Text variant="m-10" className={item.enabled ? 'text-gray-4' : 'text-gray-1'}>
                {item.label}
              </Text>
            </Pressable>
            {idx < buttons.length - 1 && <View className="h-3 w-px bg-input" />}
          </React.Fragment>
        ))}
      </View>

      {/* ── 단체복 바텀시트 ── */}
      <AppBottomSheet
        open={openType === 'uniform'}
        onOpenChange={handleUniformSheetOpenChange}
        title="단체복 정보"
        confirmText="변경"
        confirmDisabled={confirmDisabled}
        onConfirm={() => {
          const optNo = Number(uniformSize)
          if (!Number.isNaN(optNo) && optNo > 0) {
            onUpdateUniform(optNo)
          }
          setOpenType(null)
          setUniformSelectOpen(false)
        }}
        dynamicSizing
      >
        {isLoadingExtras ? (
          <View className="items-center justify-center py-8">
            <ActivityIndicator size="small" />
          </View>
        ) : (
          <View className="gap-3 px-6">
            {/* 단체복 타이틀 */}
            <Text variant="m-7" className="text-foreground">
              {uniformTitle}
            </Text>

            {/* 셀렉트 박스 — 마감 시 비활성(회색) */}
            <Pressable
              style={{ height: 56 }}
              className={cn(
                'flex-row items-center justify-between rounded-md border px-4',
                uniformDeadlinePassed
                  ? 'border-input bg-disabled'
                  : uniformSelectOpen
                    ? 'border-primary'
                    : 'border-input'
              )}
              disabled={uniformDeadlinePassed}
              onPress={() => setUniformSelectOpen((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel="단체복 사이즈 선택"
              accessibilityState={{ expanded: uniformSelectOpen, disabled: uniformDeadlinePassed }}
            >
              {uniformSize.length > 0 ? (
                <Text
                  variant="m-8"
                  className={uniformDeadlinePassed ? 'text-gray-1' : 'text-foreground'}
                >
                  {selectedLabel}
                </Text>
              ) : (
                <Text variant="m-8" className="text-gray-1">
                  단체복을 선택해 주세요
                </Text>
              )}
              {/* 열림: 회색 삼각형을 180° 회전(▲) — up 에셋은 fill=white 라 흰 시트에서 안 보임 */}
              <IconNavArrowDown
                width={16}
                height={16}
                style={uniformSelectOpen ? { transform: [{ rotate: '180deg' }] } : undefined}
              />
            </Pressable>

            {/* 인라인 드롭다운 옵션 목록 — 마감 시 비활성이라 열리지 않음 */}
            {!uniformDeadlinePassed && uniformSelectOpen && (
              <View className="rounded-md border border-input">
                {uniformChoices.map((choice, idx) => (
                  <Pressable
                    key={choice.value}
                    className={cn(
                      'px-4 py-3',
                      idx < uniformChoices.length - 1 && 'border-b border-input'
                    )}
                    onPress={() => {
                      setUniformSize(choice.value)
                      setUniformSelectOpen(false)
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={choice.label}
                    accessibilityState={{ selected: uniformSize === choice.value }}
                  >
                    <Text
                      variant="m-8"
                      className={uniformSize === choice.value ? 'text-primary' : 'text-foreground'}
                    >
                      {choice.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/*
             * 접수 마감일 표시 + 마감 배지.
             * 마감(uniformDeadlinePassed) 시: 셀렉트 비활성 + 변경 버튼 비활성(confirmDisabled) + 마감 배지.
             * 기획: 마감 지나면 변경 불가.
             */}
            {uniformDeadline.length > 0 ? (
              <View className="flex-row items-center gap-3 rounded-md bg-disabled px-4 py-2">
                <Text variant="m-11" className="text-gray-3">
                  접수 마감일
                </Text>
                <Text
                  variant="m-9"
                  className={uniformDeadlinePassed ? 'text-gray-1' : 'text-primary'}
                >
                  {uniformDeadline}
                </Text>
                {uniformDeadlinePassed && <Badge variant="danger">마감</Badge>}
              </View>
            ) : null}
          </View>
        )}
      </AppBottomSheet>

      {/* ── 객실 바텀시트 ── */}
      <AppBottomSheet
        open={openType === 'room'}
        onOpenChange={(open) => {
          if (!open) setOpenType(null)
        }}
        title="객실 정보"
        confirmText="확인"
        onConfirm={() => setOpenType(null)}
        snapPoints={['35%']}
      >
        {isLoadingExtras ? (
          <View className="items-center justify-center py-8">
            <ActivityIndicator size="small" />
          </View>
        ) : (
          <View className="px-6">
            <Badge variant="primary" className="self-start">
              {roomInfo.type}
            </Badge>
            <Text variant="m-4" className="mt-2 text-foreground">
              {roomInfo.propertyName}
            </Text>
            <View className="mt-3 gap-1">
              <View className="flex-row items-center gap-2">
                <Text variant="m-7" className="text-gray-3">
                  객실 번호
                </Text>
                <Text variant="m-7" className="ml-2 text-gray-2">
                  {roomInfo.num}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Text variant="m-7" className="text-gray-3">
                  룸메이트
                </Text>
                <Text variant="m-7" className="ml-2 text-gray-2">
                  {roomInfo.mate.length > 0
                    ? roomInfo.mate.join(', ')
                    : hasRoomAssignment
                      ? '없음'
                      : '-'}
                </Text>
              </View>
            </View>
          </View>
        )}
      </AppBottomSheet>
    </>
  )
}

ScheduleActionButton.displayName = 'ScheduleActionButton'
