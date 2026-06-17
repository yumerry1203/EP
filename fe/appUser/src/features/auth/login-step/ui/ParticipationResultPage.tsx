import IconAlarmClock from '@assets/images/common/icon_alarm_clock.svg'
import IconCalendarCheck from '@assets/images/common/icon_calendar_check.svg'
import IconLoudspeaker from '@assets/images/common/icon_loudspeaker.svg'
import { colors as efColors, gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { type ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { CompletionInteraction } from '@/shared/components/completion-interaction'
import { Text } from '@/shared/ui/text'

const BG_GRADIENT_HEIGHT = 312

interface ParticipationResultPageProps {
  variant: 'accept' | 'reject'
  /** 응답 변경 마감일 (예: "1월 1일(월)") — 시계 안내 카드에 빨간 강조로 노출 */
  deadlineLabel: string
  submitting?: boolean
  onConfirm: () => void
}

/**
 * Step 3 — 행사 참가 응답 결과 화면 (시안 APP_INV_01_P 3/4 · 4/4)
 */
export const ParticipationResultPage = ({
  variant,
  deadlineLabel,
  submitting = false,
  onConfirm,
}: ParticipationResultPageProps) => {
  const isAccept = variant === 'accept'

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} className="flex-1 bg-background">
      {/* 그라데이션 배경 — 화면 상단부터 312px (TODAY HomePage 와 동일 패턴) */}
      <LinearGradient
        colors={[efColors.primary[10], efColors.background]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        style={[styles.bgGradient, { height: BG_GRADIENT_HEIGHT }]}
      />

      <View className="flex-1 px-6" style={{ paddingTop: 111 }}>
        {/* 일러스트 + 메인 카피 */}
        <View className="items-center gap-4">
          <View className="items-center justify-center">
            <CompletionInteraction variant={isAccept ? 'applause' : 'whistle'} />
          </View>
          <Text variant="m-1" className="text-center text-foreground">
            {isAccept
              ? '참가 등록이 완료되었어요\n행사에서 '
              : '불참 등록이 완료되었어요\n다음에 '}
            <Text variant="m-1" className="text-primary">
              {isAccept ? '곧 만나요!' : '꼭 함께해요!'}
            </Text>
          </Text>
        </View>

        {/* 안내 카드 2개 */}
        <View className="gap-6" style={{ marginTop: 60 }}>
          <InfoCard
            icon={<IconAlarmClock width={44} height={44} />}
            content={
              <Text variant="m-4" className="text-center text-foreground">
                {deadlineLabel ? (
                  <Text variant="m-4" className="text-danger">
                    {deadlineLabel}
                  </Text>
                ) : null}
                {deadlineLabel ? '까지\n' : ''}앱에서 참석 여부 변경 가능
              </Text>
            }
          />
          <InfoCard
            icon={
              isAccept ? (
                <IconCalendarCheck width={44} height={44} />
              ) : (
                <IconLoudspeaker width={44} height={44} />
              )
            }
            content={
              <Text variant="m-4" className="text-center text-foreground">
                {isAccept
                  ? '행사 일정, 변경 사항은\n앱에서 실시간 확인 가능'
                  : '이후 공지사항은 별도\n안내 예정'}
              </Text>
            }
          />
        </View>
      </View>

      {/* 하단 풀너비 [확인] gradient */}
      <Pressable
        onPress={onConfirm}
        disabled={submitting}
        accessibilityRole="button"
        accessibilityLabel="확인"
        accessibilityState={{ disabled: submitting, busy: submitting }}
        className="h-14 items-center justify-center overflow-hidden"
      >
        <LinearGradient
          colors={[gradientColors.primary[0], gradientColors.primary[1]]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[StyleSheet.absoluteFillObject, submitting && { opacity: 0.6 }]}
          pointerEvents="none"
        />
        <Text variant="m-6" className="text-white">
          확인
        </Text>
      </Pressable>
    </SafeAreaView>
  )
}
ParticipationResultPage.displayName = 'ParticipationResultPage'

const InfoCard = ({ icon, content }: { icon: ReactNode; content: ReactNode }) => (
  <View className="flex-row items-center gap-4 rounded-lg bg-disabled p-6">
    <View className="h-14 w-14 items-center justify-center rounded-full bg-background">
      {icon}
    </View>
    <View className="flex-1 items-center">{content}</View>
  </View>
)
InfoCard.displayName = 'ParticipationResultInfoCard'

const styles = StyleSheet.create({
  bgGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
})
