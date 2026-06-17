import { Pressable, View } from 'react-native'

import { haptic } from '@/shared/lib/haptic'
import { Checkbox } from '@/shared/ui/checkbox'
import { Text } from '@/shared/ui/text'

import type { ReagreeTermRow } from '../useReagreeTermsDetails'

interface TermsReagreeItemCardProps {
  term: ReagreeTermRow
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  onViewContent: () => void
}

/**
 * 약관 재동의 단일 항목 (체크 + 제목 + 버전 + "보기" 액션)
 *
 * RN 전용 결정: 약관 본문은 카드 안에 인라인 표시하지 않고 "보기" 액션으로
 * 풀스크린 모달(`TermsDetailModal` 재사용)을 띄운다.
 * - webAdmin 은 카드 내부에 `dangerouslySetInnerHTML` 로 인라인 표시하지만
 *   RN 에선 동등 인라인 HTML 표시 수단이 없고 WebView 인라인은 성능·UX 부담이 큼
 * - 모바일에선 본문이 길어 인라인 표시 시 스크롤 중첩으로 UX 저하
 */
export const TermsReagreeItemCard = ({
  term,
  checked,
  onCheckedChange,
  onViewContent,
}: TermsReagreeItemCardProps) => {
  const handleToggle = () => {
    haptic.press()
    onCheckedChange(!checked)
  }

  const handleViewContent = () => {
    haptic.press()
    onViewContent()
  }

  return (
    <View className="flex-col gap-3 px-5 py-4 border border-gray-1 rounded-md">
      <Pressable
        onPress={handleToggle}
        accessibilityRole="button"
        accessibilityLabel={`${term.termsName} 동의${checked ? ' 해제' : ''}`}
        className="flex-row gap-3 items-start"
      >
        <Checkbox checked={checked} onValueChange={onCheckedChange} />
        <View className="flex-1 gap-1">
          <Text variant="m-7" className="text-foreground">
            {term.termsName}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text variant="m-12" className="text-gray-2">
              버전 {term.version}
            </Text>
            {term.requiredYn === 'Y' ? (
              <Text variant="m-12" className="text-danger">
                [필수]
              </Text>
            ) : (
              <Text variant="m-12" className="text-gray-1">
                [선택]
              </Text>
            )}
          </View>
        </View>
      </Pressable>

      {term.contentYn === 'Y' && term.content ? (
        <Pressable
          onPress={handleViewContent}
          accessibilityRole="button"
          accessibilityLabel={`${term.termsName} 본문 보기`}
          className="self-start"
        >
          <Text variant="m-11" className="text-primary underline">
            전문 보기
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

TermsReagreeItemCard.displayName = 'TermsReagreeItemCard'
