import IconBack from '@assets/images/icons/icon_back.svg'
import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import { useRouter } from 'expo-router'
import * as React from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

export interface DetailHeaderProps {
  title: string
  onBack?: () => void
  className?: string
  /** 좌측 아이콘 — 'back'(기본, 뒤로가기 화살표) / 'close'(팝업형 X 닫기) */
  leadingIcon?: 'back' | 'close'
}

/**
 * 상세 페이지용 헤더 컴포넌트
 * 뒤로가기(또는 닫기) 버튼 + 타이틀
 * app DetailHeader 대응
 */
export const DetailHeader = ({
  title,
  onBack,
  className,
  leadingIcon = 'back',
}: DetailHeaderProps) => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { sw } = useDesignScale()
  const isClose = leadingIcon === 'close'
  const LeadingIcon = isClose ? IconCancelBlack : IconBack
  const handleBack = () => {
    if (onBack) {
      onBack()
      return
    }
    router.back()
  }

  return (
    <View
      className={cn('flex-row items-center bg-background', className)}
      style={{ paddingTop: insets.top, height: insets.top + sw(56), paddingHorizontal: sw(24) }}
      accessibilityRole="header"
    >
      <Pressable
        onPress={handleBack}
        hitSlop={12}
        accessibilityLabel={isClose ? '닫기' : '뒤로가기'}
        accessibilityRole="button"
        className="mr-4"
      >
        <LeadingIcon width={24} height={24} />
      </Pressable>
      <Text variant="title-5" className="flex-1 text-foreground">
        {title}
      </Text>
    </View>
  )
}

DetailHeader.displayName = 'DetailHeader'
