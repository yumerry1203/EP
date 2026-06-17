import IconAdmin from '@assets/images/common/icon_admin.svg'
import IconAdmin2 from '@assets/images/common/icon_admin2.svg'
import IconTooltip from '@assets/images/common/icon_tooltip_gray.svg'
import type * as React from 'react'
import { View } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { Text } from '@/shared/ui/text'

/**
 * 공지 바텀시트 (운영자 공지 · 일정 공지) — 단일 출처.
 *
 * 일정 카드(ScheduleCard)·옵션 sub-item(OptionDetailSubItem) 등에서 공유.
 * 콘텐츠 높이에 맞추고(`dynamicSizing`) 상단 핸들은 숨긴다(`hideHandle`).
 */
export interface NoticeBottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** operator = 운영자 공지(운영자 전용 안내 툴팁 포함) · schedule = 일정 공지 */
  variant: 'operator' | 'schedule'
  /** 공지 본문 */
  content: string
}

interface VariantConfig {
  title: string
  Icon: React.FC<SvgProps>
  tooltip: string | null
}

const VARIANT: Record<NoticeBottomSheetProps['variant'], VariantConfig> = {
  operator: {
    title: '운영자 공지',
    Icon: IconAdmin,
    tooltip: '행사 운영자만 조회하는 공지입니다.',
  },
  schedule: {
    title: '일정 공지',
    Icon: IconAdmin2,
    tooltip: null,
  },
}

export const NoticeBottomSheet = ({
  open,
  onOpenChange,
  variant,
  content,
}: NoticeBottomSheetProps) => {
  const { title, Icon, tooltip } = VARIANT[variant]
  return (
    <AppBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      confirmText="확인"
      onConfirm={() => onOpenChange(false)}
      dynamicSizing
      hideHandle
    >
      <View className="gap-5 px-6 py-5">
        <Icon width={40} height={40} style={{ alignSelf: 'center' }} />
        <Text variant="m-8" className="text-foreground">
          {content}
        </Text>
        {tooltip != null && (
          <View className="flex-row items-center gap-1 rounded-lg bg-disabled p-3">
            <IconTooltip width={24} height={24} />
            <Text variant="m-11" className="flex-1 text-gray-3">
              {tooltip}
            </Text>
          </View>
        )}
      </View>
    </AppBottomSheet>
  )
}

NoticeBottomSheet.displayName = 'NoticeBottomSheet'
