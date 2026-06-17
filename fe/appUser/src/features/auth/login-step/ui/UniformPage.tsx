import IconUniformLaterGuide from '@assets/images/common/img_uniform_later_guide.png'
import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import IconToday from '@assets/images/icons/icon_today.svg'
import { Redirect } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'

import { useLoginStepUniform } from '@/features/auth/login-step/useLoginStepUniform'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { AppImage } from '@/shared/components/app-image'
import { formatYYYYMMDDKoreanFull, formatYYYYMMDDKoreanWithDay } from '@/shared/lib/format'
import { haptic } from '@/shared/lib/haptic'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Button } from '@/shared/ui/button'
import { Radio, type RadioItem } from '@/shared/ui/radio'
import { Text } from '@/shared/ui/text'

// ----------------------------------------------------------------
// "나중에 선택하면 안되나요?" 안내 바텀시트 본문
// 이미지 + 본문 텍스트 (디자인 정본 그대로)
// ----------------------------------------------------------------
const UniformLaterGuideContent = () => (
  <View className="gap-6 px-6 pb-6">
    <View className="items-center">
      <AppImage
        source={IconUniformLaterGuide}
        style={{ width: 312, height: 140 }}
        contentFit="contain"
      />
    </View>
    <View className="gap-3">
      <Text variant="m-8" className="text-gray-4">
        {'선택 마감일 전까지는 [X] 버튼을 눌러 나가셔도 괜찮아요. 이후에도 '}
        <Text variant="m-6" className="text-gray-4">
          [행사 → 준비 중 행사]
        </Text>
        {' 메뉴에서'}
      </Text>
      <Text variant="m-8" className="text-gray-4">
        {'단체복 사이즈를 다시 선택하실 수 있어요.\n단, '}
        <Text variant="m-6" className="text-gray-4">
          마감일 이후에는 선택이 불가능
        </Text>
        {'하니 기한 내에 꼭 선택해 주세요.'}
      </Text>
    </View>
  </View>
)
UniformLaterGuideContent.displayName = 'UniformLaterGuideContent'

// ----------------------------------------------------------------
// UniformPage — Step 4 단체복 선택
// ----------------------------------------------------------------
export const UniformPage = () => {
  const { stepData, submitting, submit, skip } = useLoginStepUniform()
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const insets = useSafeAreaInsets()
  const [draft, setDraft] = useState<string>('')
  const [openGuide, setOpenGuide] = useState(false)

  const radioItems = useMemo<RadioItem[]>(() => {
    if (!stepData) return []
    return stepData.optionList.map((opt) => ({
      value: String(opt.uniformOptionNo),
      label: opt.optionName,
    }))
  }, [stepData])

  if (!stepData) {
    return <Redirect href="/(auth)/login" />
  }

  const categoryName = stepData.uniformCategoryName ?? '단체복'
  const deadlineLabel = formatYYYYMMDDKoreanWithDay(stepData.uniformInputDeadlineDate, {
    weekday: 'short',
    fallback: stepData.uniformInputDeadlineDate,
  })
  const deadlineFullDate = formatYYYYMMDDKoreanFull(
    stepData.uniformInputDeadlineDate,
    stepData.uniformInputDeadlineDate
  )

  const handleSubmit = () => {
    if (!draft || submitting) return
    haptic.success()
    submit(Number(draft))
  }

  const handlePressClose = async () => {
    haptic.press()
    const goLater = await showConfirm({
      title: '나중에 답변주셔도 돼요.',
      description: (
        <Text variant="m-8" className="text-center text-gray-3">
          {`선택 마감일(${deadlineFullDate}) 전까지\n행사 → 준비중 행사에서\n단체복 사이즈를 다시 선택할 수 있어요.`}
        </Text>
      ),
      cancelText: '지금 할게요',
      confirmText: '나중에 할게요',
    })
    if (goLater) {
      skip()
    }
  }

  const handleOpenGuide = () => {
    haptic.press()
    setOpenGuide(true)
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      {/* 인라인 헤더: X 닫기 변형 (뒤로가기 아님) */}
      <View className="flex-row items-center gap-4 px-6 py-3">
        <Pressable
          onPress={handlePressClose}
          accessibilityRole="button"
          accessibilityLabel="단체복 선택 닫기"
          className="h-6 w-6 items-center justify-center"
        >
          <IconCancelBlack width={24} height={24} />
        </Pressable>
        <Text variant="title-5" className="flex-1 text-foreground">
          {`${categoryName} 사이즈`}
        </Text>
      </View>

      {/* 본문: 옵션이 많으면 스크롤 (헤더·하단 버튼 고정). 간격은 디자인 정본 */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}
      >
        <Text variant="m-1" className="text-foreground">
          {`${categoryName} 사이즈를\n선택해주세요`}
        </Text>

        {/* 마감일 칩 — 가로 풀너비. text→마감일 24, 내부 label→date 16 */}
        <View className="mt-6 flex-row items-center gap-4 rounded-md bg-primary-10 px-5 py-2">
          <View className="flex-row items-center gap-2">
            <IconToday width={20} height={20} />
            <Text variant="m-8" className="text-gray-3">
              선택 마감일
            </Text>
          </View>
          <Text variant="m-7" className="text-gray-4">
            {deadlineLabel}
          </Text>
        </View>

        {/* 옵션 라디오 리스트 (circle + 좌측 라벨, p-7 카드) — 마감일과 48 간격 */}
        <View className="mt-12">
          <Radio
            items={radioItems}
            value={draft}
            onChange={(value) => {
              haptic.press()
              setDraft(value)
            }}
            variant="list"
            disabled={submitting}
          />
        </View>

        {/* "나중에 선택하면 안되나요?" 텍스트 버튼 — 옵션과 32 간격 */}
        <Pressable
          onPress={handleOpenGuide}
          accessibilityRole="button"
          accessibilityLabel="나중에 선택해도 되는지 안내 열기"
          className="mt-8 self-center py-2"
        >
          <Text variant="m-10" className="text-gray-2 underline">
            나중에 선택하면 안되나요?
          </Text>
        </Pressable>
      </ScrollView>

      {/* 하단 고정 버튼 — SafeArea bottom 인셋 직접 처리 */}
      <View
        className="bg-background"
        style={{ paddingBottom: insets.bottom > 0 ? insets.bottom : 0 }}
      >
        <Button
          variant={draft ? 'gradient' : 'default'}
          size="lg"
          className="w-full rounded-none"
          onPress={handleSubmit}
          disabled={!draft}
          loading={submitting}
          accessibilityLabel="단체복 사이즈 선택 완료"
        >
          선택 완료
        </Button>
      </View>

      <AppBottomSheet
        open={openGuide}
        onOpenChange={setOpenGuide}
        title="나중에 선택하면 안되나요?"
        confirmText="확인"
        onConfirm={() => setOpenGuide(false)}
        dynamicSizing
      >
        <UniformLaterGuideContent />
      </AppBottomSheet>
    </SafeAreaView>
  )
}
UniformPage.displayName = 'UniformPage'
