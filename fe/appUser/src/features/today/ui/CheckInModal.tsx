import IconCheckWhite from '@assets/images/icons/icon_check_white.svg'
import IconPlace from '@assets/images/icons/icon_location.svg'
import IconTime from '@assets/images/icons/icon_time.svg'
import type React from 'react'
import { View } from 'react-native'

import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { Text } from '@/shared/ui/text'

/**
 * 일정 체크인 모달 (presentational) — Figma `APP_TODAY_010104_POP`
 *
 * 트리거(기획서 `app-push-templates` APPPU-019 / `APP_TODAY_010104_POP`):
 *   - 일정 시작 10분 전 앱푸시 탭 → TODAY 이동 → 본 모달
 *   - TODAY 진입 시 미체크인 임박 일정 존재 시 본 모달
 *
 * 본 컴포넌트는 **표시 전용**(데이터·체크인 호출은 호출부 훅이 담당).
 * 체크인 버튼은 AppBottomSheet 내장 gradient confirm(디자인 PC/Btn/56 그라데이션과 동일 토큰)을 사용.
 */
export interface CheckInModalTransport {
  /** 교통수단 아이콘 (버스·비행기 등) — 호출부가 교통유형에 맞게 주입 */
  icon?: React.ReactNode
  /** 교통수단 태그 라벨 (예: 버스) */
  label: string
  /** 교통수단명 (예: 버스 B-1호차) */
  name: string
}

export interface CheckInModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 일정명 (예: 제주도 중문승마체험) */
  scheduleName: string
  /** 시간 텍스트 (예: 08:50 ~ 10:30) */
  timeText: string
  /** 장소 */
  place: string
  /** 교통수단 연결 시에만 전달 — 없으면 교통 행 미노출 (Figma 교통없음 변형) */
  transport?: CheckInModalTransport
  /** 체크인하기 버튼 핸들러 */
  onCheckIn: () => void | Promise<void>
  /** 체크인 진행 중/비활성 */
  checkInDisabled?: boolean
}

interface InfoRowProps {
  icon: React.ReactNode
  label: string
  value: string
}

const InfoRow = ({ icon, label, value }: InfoRowProps) => (
  <View className="flex-row items-center gap-4">
    <View className="flex-row items-center gap-2">
      {icon}
      <Text variant="m-7" className="w-12 text-gray-2">
        {label}
      </Text>
    </View>
    <Text variant="m-7" className="flex-1 text-gray-3">
      {value}
    </Text>
  </View>
)

InfoRow.displayName = 'CheckInModalInfoRow'

export const CheckInModal = ({
  open,
  onOpenChange,
  scheduleName,
  timeText,
  place,
  transport,
  onCheckIn,
  checkInDisabled = false,
}: CheckInModalProps) => {
  return (
    <AppBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title=""
      hideHandle
      dynamicSizing
      confirmText="체크인하기"
      onConfirm={onCheckIn}
      confirmDisabled={checkInDisabled}
    >
      <View className="gap-6 px-6 pb-2">
        {/* 타이틀 영역 */}
        <View className="items-center gap-3">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-70">
            <IconCheckWhite width={20} height={20} />
          </View>
          <View className="items-center gap-1">
            <Text variant="m-2" className="text-center text-foreground">
              시작 전{' '}
              <Text variant="m-2" className="text-primary">
                체크인을 완료
              </Text>
              해 주세요
            </Text>
            <Text variant="m-8" className="text-gray-3">
              곧 일정이 시작됩니다.
            </Text>
          </View>
        </View>

        {/* 일정 정보 카드 */}
        <View className="w-full gap-4 rounded-md bg-muted p-6">
          <View className="w-full gap-2">
            {transport ? (
              <View className="w-full flex-row items-center gap-2">
                <View className="flex-row items-center gap-1 self-start rounded-full border border-input bg-background px-3 py-1">
                  {transport.icon}
                  <Text variant="body-6" className="text-gray-3">
                    {transport.label}
                  </Text>
                </View>
                <Text variant="m-7" className="flex-1 text-gray-3">
                  {transport.name}
                </Text>
              </View>
            ) : null}
            <Text variant="m-2" className="text-foreground">
              {scheduleName}
            </Text>
          </View>

          <View className="w-full gap-1">
            <InfoRow icon={<IconTime width={16} height={16} />} label="시간" value={timeText} />
            <InfoRow icon={<IconPlace width={16} height={16} />} label="장소" value={place} />
          </View>
        </View>
      </View>
    </AppBottomSheet>
  )
}

CheckInModal.displayName = 'CheckInModal'
