import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import { Pressable, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { TermsHtmlView } from '@/entities/terms/ui/TermsHtmlView'
import { Text } from '@/shared/ui/text'

export interface TermsDetailScreenProps {
  /** 헤더에 표시할 약관명 (서버 termsName 그대로) */
  title: string
  /** 약관 본문 HTML (서버 content 그대로) */
  htmlContent: string
  /** 헤더 X 버튼 또는 Android 하드웨어 back 콜백 */
  onClose: () => void
}

/**
 * 약관 상세 풀스크린 화면 (presentation only)
 * 현재 사용처: auth 공유 `TermsDetailModal` (회원가입 약관동의 시트·약관 재동의 화면).
 *
 * 본문 HTML 렌더링은 `entities/terms/ui/TermsHtmlView` 로 위임한다
 * (settings 약관·개인정보 화면과 공유).
 */
export const TermsDetailScreen = ({ title, htmlContent, onClose }: TermsDetailScreenProps) => (
  <SafeAreaView className="flex-1 bg-background">
    <View className="flex-row items-center gap-4 px-6 h-14">
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={`닫기: ${title}`}
        className="items-center justify-center w-6 h-6"
      >
        <IconCancelBlack width={24} height={24} />
      </Pressable>
      <Text variant="m-5" className="flex-1 text-foreground">
        {title}
      </Text>
    </View>
    <TermsHtmlView htmlContent={htmlContent} className="px-6 pb-6" />
  </SafeAreaView>
)

TermsDetailScreen.displayName = 'TermsDetailScreen'
