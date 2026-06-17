import { Modal } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { TermsDetailScreen } from './TermsDetailScreen'

export interface TermsDetailModalProps {
  open: boolean
  onClose: () => void
  title: string
  htmlContent: string
}

/**
 * 약관 상세 풀스크린 Modal 래퍼 (auth 공유 — 회원가입 약관동의·약관 재동의에서 사용).
 * - 약관 시트(AppBottomSheet) 위에 슬라이드 업으로 표시
 * - 닫으면 시트는 그대로 유지됨
 *
 * iOS의 RN <Modal> 은 루트 SafeAreaProvider context 가 전파되지 않아
 * 내부 useSafeAreaInsets()/SafeAreaView 가 0 을 반환한다 (헤더가 상태바와 겹침).
 * Modal 내부에 SafeAreaProvider 를 다시 마운트해 inset 을 복원한다.
 */
export const TermsDetailModal = ({
  open,
  onClose,
  title,
  htmlContent,
}: TermsDetailModalProps) => {
  return (
    <Modal
      visible={open}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <TermsDetailScreen title={title} htmlContent={htmlContent} onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  )
}

TermsDetailModal.displayName = 'TermsDetailModal'
