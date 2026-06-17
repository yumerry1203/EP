import IconBell from '@assets/images/icons/icon_bell.svg'
import IconClock from '@assets/images/icons/icon_clock.svg'
import IconToday from '@assets/images/icons/icon_today.svg'
import { LinearGradient } from 'expo-linear-gradient'
import * as React from 'react'
import { forwardRef } from 'react'
import { View } from 'react-native'

import { GradientText } from '@/shared/ui/gradient-text'
import { Text } from '@/shared/ui/text'

import { CompletionInteraction } from './completion-interaction'
import { Popup } from './popup'
import { RESULT_VARIANTS, type ResultVariant } from './result-variants'

export interface ResultPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 확인 버튼 콜백 — 라우팅 등 외부 로직을 여기서 전달 */
  onConfirm: () => void | Promise<void>
  variant: ResultVariant
  /** signup variant 에서 사용자 이름 (제목 하이라이트 영역) */
  userName?: string
}

/** 안내 카드용 아이콘 매핑 (participation/absence 전용) */
const ICON_MAP = {
  participation: { icon1: IconClock, icon2: IconToday },
  absence: { icon1: IconClock, icon2: IconBell },
} as const

/** signup 버튼 텍스트 */
const SIGNUP_BUTTON_TEXT = '시작하기'

/**
 * signup 본문 — 회원가입 완료 화면
 * - 상단 그라데이션 오버레이 (mint→cyan→투명)
 * - 사용자명 그라데이션 텍스트 (SVG 기반)
 */
const SignupContent = ({ userName }: { userName: string }) => (
  <>
    <LinearGradient
      colors={[
        'rgba(25,210,151,0.04)',
        'rgba(13,194,244,0.04)',
        'rgba(255,255,255,0)',
      ]}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 312,
      }}
      pointerEvents="none"
    />
    <View className="items-center w-full px-6">
      <CompletionInteraction variant="smile" />
      <View className="mt-4 w-full items-center">
        <View className="flex-row items-center justify-center flex-wrap">
          <Text variant="m-1">반가워요, </Text>
          <GradientText
            text={userName}
            fontSize={26}
            lineHeight={38}
            fontFamily="Pretendard-SemiBold"
          />
          <Text variant="m-1"> 님</Text>
        </View>
        <Text variant="m-1" className="text-center">
          회원가입이 완료되었어요!
        </Text>
      </View>
      <Text variant="m-8" className="mt-10 text-center text-foreground">
        {'초대받은 행사가 있다면\n'}
        <Text variant="m-6" className="text-foreground">[행사]</Text>
        {' 에서 확인할 수 있어요.\n필요한 안내를 차근차근 도와드릴게요.'}
      </Text>
    </View>
  </>
)
SignupContent.displayName = 'SignupContent'

/**
 * 참가/불참 결과 본문 — 동일 구조 (config-driven)
 */
const EventContent = ({ variant }: { variant: 'participation' | 'absence' }) => {
  const config = RESULT_VARIANTS[variant]
  const icons = ICON_MAP[variant]

  return (
    <View className="items-center w-full px-6">
      <config.ImageComponent width={140} height={94} />
      <View className="mt-4 w-full items-center">
        <Text variant="m-1" className="text-center w-full">
          <Text variant="m-1">{config.titleLine1}</Text>
          {config.titleHighlight ? (
            <Text variant="m-1" className="text-primary">
              {config.titleHighlight}
            </Text>
          ) : null}
        </Text>
      </View>
      <View className="gap-6 w-full" style={{ marginTop: 15 }}>
        <View className="flex-row gap-4 items-center bg-disabled rounded-xl w-full p-6">
          <View className="w-11 h-11 bg-background rounded-full items-center justify-center">
            <icons.icon1 width={20} height={20} />
          </View>
          <View className="flex-1">
            <Text variant="m-4" className="text-foreground">
              {config.text1Highlight ? (
                <Text variant="m-4" className="text-danger">
                  {config.text1Highlight}
                </Text>
              ) : null}
              {config.text1Line1}
            </Text>
          </View>
        </View>
        <View className="flex-row gap-4 items-center bg-disabled rounded-xl w-full p-6">
          <View className="w-11 h-11 bg-background rounded-full items-center justify-center">
            <icons.icon2 width={20} height={20} />
          </View>
          <Text variant="m-4" className="text-foreground flex-1">
            {config.text2}
          </Text>
        </View>
      </View>
    </View>
  )
}
EventContent.displayName = 'EventContent'

/**
 * 결과 팝업 (참가/불참/가입 완료)
 *
 * - signup: 상단 그라데이션 + 사용자명 그라데이션 텍스트 (SignupContent)
 * - participation/absence: 동일 카드 구조 (EventContent — RESULT_VARIANTS 기반)
 *
 * shared/ui 규칙:
 * - useRouter 없음 — 라우팅은 onConfirm 콜백으로 위임
 * - forwardRef 적용
 */
export const ResultPopup = forwardRef<View, ResultPopupProps>(
  ({ open, onOpenChange, onConfirm, variant, userName }, ref) => {
    const isSignup = variant === 'signup'
    const buttonText = isSignup ? SIGNUP_BUTTON_TEXT : RESULT_VARIANTS[variant].buttonText

    const handleConfirm = async () => {
      onOpenChange(false)
      await onConfirm()
    }

    return (
      <Popup
        open={open}
        onOpenChange={onOpenChange}
        confirmText={buttonText}
        onConfirm={handleConfirm}
        variant="default"
        footerVariant="rounded-none"
        showClose={false}
        showHeader={false}
        bgGradient={!isSignup}
        confirmVariant="gradient"
      >
        <View ref={ref} className="flex-1 items-center justify-center">
          {isSignup ? (
            <SignupContent userName={userName ?? ''} />
          ) : (
            <EventContent variant={variant} />
          )}
        </View>
      </Popup>
    )
  },
)

ResultPopup.displayName = 'ResultPopup'
