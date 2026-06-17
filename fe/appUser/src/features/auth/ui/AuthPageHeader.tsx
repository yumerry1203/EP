import IconBack from '@assets/images/icons/icon_back.svg'
import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import { router } from 'expo-router'
import { useCallback } from 'react'
import { Pressable, View } from 'react-native'

import { toHref } from '@/shared/lib/router'
import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'
export interface AuthPageHeaderProps {
  /** 헤더에 표시할 제목 */
  title: string
  /**
   * 뒤로가기 시 이동할 경로.
   * - 지정 시: `router.replace(toHref(backTo))` — 현재 스택을 교체 (히스토리 미누적)
   * - 미지정 시: `router.back()` — 자연 스택 팝
   */
  backTo?: string
  /**
   * 뒤로가기 동작을 커스텀할 콜백.
   * 지정 시: `backTo`/`router.back()` 기본 이동 대신 이 콜백을 호출합니다.
   * 예) 모달 표시 후 '예' 눌렀을 때만 로그인으로 이동
   */
  onBackPress?: () => void | Promise<void>
  /**
   * 좌측 아이콘 종류.
   * - `'back'`(기본): 뒤로가기 화살표
   * - `'close'`: X(닫기) 아이콘 — 닫기 전 확인 모달 등 `onBackPress` 와 함께 사용
   */
  leadingIcon?: 'back' | 'close'
  /** 루트에 줄 추가 className */
  className?: string
}

/**
 * 인증 플로우 공통 헤더
 * 뒤로가기 버튼 + 제목. 로그인, 회원가입, 초대 이메일, 아이디/비밀번호 찾기 등에서 재사용.
 */
export const AuthPageHeader = ({
  title,
  backTo,
  onBackPress,
  leadingIcon = 'back',
  className,
}: AuthPageHeaderProps) => {
  const handleBack = useCallback(() => {
    if (onBackPress) {
      void onBackPress()
      return
    }
    if (backTo) {
      router.replace(toHref(backTo))
    } else {
      router.back()
    }
  }, [backTo, onBackPress])

  const isClose = leadingIcon === 'close'
  const LeadingIcon = isClose ? IconCancelBlack : IconBack

  return (
    <View
      className={cn('flex-row items-center px-6 h-14', className)}
      accessibilityRole="header"
    >
      <Pressable
        onPress={handleBack}
        accessibilityLabel={`${isClose ? '닫기' : '뒤로가기'}: ${title}`}
        accessibilityRole="button"
        className="flex-row items-center gap-4 flex-1"
      >
        <View
          className="items-center justify-center w-8 h-8"
          importantForAccessibility="no"
          accessible={false}
        >
          <LeadingIcon width={24} height={24} />
        </View>
        <Text
          variant="m-5"
          className="text-foreground"
          importantForAccessibility="no"
          accessible={false}
        >
          {title}
        </Text>
      </Pressable>
    </View>
  )
}

AuthPageHeader.displayName = 'AuthPageHeader'
