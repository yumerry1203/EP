import IconLocation from '@assets/images/common/icon_location.svg'
import IconParticipants from '@assets/images/common/icon_participants.svg'
import IconTime from '@assets/images/icons/icon_time.svg'
import { colors as efColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { Redirect } from 'expo-router'
import { type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useLoginStepParticipation } from '@/features/auth/login-step/useLoginStepParticipation'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'
import { CompletionInteraction } from '@/shared/components/completion-interaction'
import {
  formatYYYYMMDDKoreanShort,
  formatYYYYMMDDKoreanWithDay,
} from '@/shared/lib/format'
import { haptic } from '@/shared/lib/haptic'
import { cn } from '@/shared/lib/utils'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { ParticipationResultPage } from './ParticipationResultPage'

const HEADER_HEIGHT = 56
const BG_GRADIENT_HEIGHT = 312

/**
 * Step 3 — 행사 참가 응답 (시안 APP_INV_01_P 1/4)
 *
 * 1행사 1풀스크린. submit(P/NP) 직후 결과 화면(3/4·4/4) 노출 → [확인] → 다음 step apply.
 * 헤더 X / underline 텍스트 → "나중에" confirm alert → submit('L') 즉시 다음 step.
 */
export const ParticipationPage = () => {
  const { currentEvent, submitting, submit, pendingResult, confirmResult } =
    useLoginStepParticipation()
  const showConfirm = useAlertStore((s) => s.showConfirm)

  if (pendingResult) {
    return (
      <ParticipationResultPage
        variant={pendingResult.status === 'P' ? 'accept' : 'reject'}
        deadlineLabel={formatYYYYMMDDKoreanWithDay(currentEvent?.endDate ?? '', {
          weekday: 'short',
          fallback: '',
        })}
        submitting={submitting}
        onConfirm={() => void confirmResult()}
      />
    )
  }

  if (!currentEvent) {
    return <Redirect href="/(auth)/login" />
  }

  const scheduleStart = formatYYYYMMDDKoreanWithDay(currentEvent.startDate, {
    weekday: 'long',
    fallback: currentEvent.startDate,
  })
  const scheduleEnd = formatYYYYMMDDKoreanWithDay(currentEvent.endDate, {
    weekday: 'long',
    fallback: currentEvent.endDate,
  })
  // 응답 마감 = 행사 시작일 직전까지 (서버 inviteDeadlineDate 필드 부재로 startDate 임시 사용)
  const deadlineLabel = formatYYYYMMDDKoreanShort(currentEvent.startDate)

  // 헤더 X / underline → "나중에" 확인 → 동의 시 submit('L') 로 다음 step 진행
  const handleClose = async () => {
    haptic.press()
    const deadlineSentence = deadlineLabel
      ? `초대 마감일(${deadlineLabel}) 전까지`
      : '초대 마감일 전까지'
    const goLater = await showConfirm({
      title: '나중에 답변주셔도 돼요.',
      description: (
        <Text variant="m-8" className="text-center text-gray-3">
          {`${deadlineSentence}\n행사 → 준비중 행사에서\n참가 여부를 다시 선택할 수 있어요.`}
        </Text>
      ),
      cancelText: '지금 할게요',
      confirmText: '나중에 할게요',
    })
    if (goLater) {
      void submit('L')
    }
  }

  const handleAccept = () => {
    haptic.press()
    void submit('P')
  }
  const handleReject = () => {
    haptic.press()
    void submit('NP')
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1">
        {/* 그라데이션 배경 — 헤더 아래부터 시작 (TODAY HomePage 와 동일 패턴) */}
        <LinearGradient
          colors={[efColors.primary[10], efColors.background]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          pointerEvents="none"
          style={[styles.bgGradient, { top: HEADER_HEIGHT, height: BG_GRADIENT_HEIGHT }]}
        />
        {/* 헤더 X → 나중에 답변 확인 모달 */}
        <AuthPageHeader
          title="초대장 도착"
          className="bg-background"
          leadingIcon="close"
          onBackPress={() => void handleClose()}
        />
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-8 px-6 pt-10 pb-6"
        >
          {/* Title — 초대장(봉투) 인터랙션 + 26px 카피 */}
          <View className="items-center gap-4">
            <CompletionInteraction variant="letter" />
            <Text variant="m-1" className="text-center text-foreground">
              {currentEvent.nickname}님을 위한{'\n'}
              <Text variant="m-1" className="text-primary">
                초대장이 도착
              </Text>
              했습니다.
            </Text>
          </View>

          {/* 정보 카드 — 시안: f6f8f9 rounded-12 p-6 + 행사명 18 SB + 구분선 + (시간/장소/참가자명) */}
          <View className="gap-3 rounded-lg bg-disabled p-6">
            <Text variant="m-4" className="text-foreground">
              {currentEvent.eventTitle}
            </Text>
            <View className="my-2 h-px bg-line" />
            <View className="gap-3">
              <InfoRow
                icon={<IconTime width={16} height={16} />}
                label="시간"
                value={`${scheduleStart}\n~ ${scheduleEnd}`}
              />
              <InfoRow
                icon={<IconLocation width={16} height={16} />}
                label="장소"
                value={currentEvent.eventLocation}
              />
              <InfoRow
                icon={<IconParticipants width={16} height={16} />}
                label="참가자명(별명)"
                value={currentEvent.nickname}
              />
            </View>
          </View>

          {/* "나중에" underline — 마감일 한글 포맷 */}
          <Pressable
            onPress={() => void handleClose()}
            accessibilityRole="button"
            accessibilityLabel="나중에 답변하기"
            className="self-center py-2"
          >
            <Text variant="m-10" className="text-gray-2 underline">
              {deadlineLabel
                ? `${deadlineLabel}까지 생각해보고 답할게요`
                : '조금 더 생각해보고 답할게요'}
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* 하단 풀너비 2버튼 */}
      <View className="flex-row">
        <Button
          variant="common"
          size="lg"
          loading={submitting}
          disabled={submitting}
          onPress={handleReject}
          className="h-14 flex-1 rounded-none border-0 border-t border-gray-4"
          accessibilityLabel="불참할게요"
        >
          불참할게요
        </Button>
        <Button
          variant="gradient"
          size="lg"
          loading={submitting}
          disabled={submitting}
          onPress={handleAccept}
          className="h-14 flex-1 rounded-none"
          accessibilityLabel="참가할게요"
        >
          참가할게요
        </Button>
      </View>
    </SafeAreaView>
  )
}
ParticipationPage.displayName = 'ParticipationPage'

const InfoRow = ({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) => {
  // value 에 줄바꿈이 있으면 라벨/아이콘은 위 정렬(시안 시간 row), 단일 라인은 가운데 정렬
  const isMultiline = value.includes('\n')
  return (
    <View className={cn('flex-row gap-2', isMultiline ? 'items-start' : 'items-center')}>
      <View className="flex-row items-center gap-2">
        <View
          className="h-6 w-6 items-center justify-center rounded-full"
          style={{ backgroundColor: efColors.chromeDivider }}
        >
          {icon}
        </View>
        <Text variant="m-7" className="text-gray-2">
          {label}
        </Text>
      </View>
      <Text variant="m-7" className="flex-1 text-right text-foreground">
        {value}
      </Text>
    </View>
  )
}
InfoRow.displayName = 'ParticipationInfoRow'

const styles = StyleSheet.create({
  bgGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
})
