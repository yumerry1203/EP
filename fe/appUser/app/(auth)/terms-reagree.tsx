import { SafeAreaView } from 'react-native-safe-area-context'

import { TermsReagreePage } from '@/features/auth/terms-reagree/ui/TermsReagreePage'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

/**
 * 약관 재동의 라우트 (/(auth)/terms-reagree)
 *
 * 진입: 로그인/조직선택/초대수락 응답에 `stepData.termsReagreeRequired === true` 가 포함된 경우
 *   `applyAppLoginStepResult` 가 이 화면으로 replace.
 *
 * @todo 디자인·기획 확정 후 보강:
 *   - 뒤로가기 정책 (현재 헤더 백버튼 없음 — 약관 미동의 상태로 빠져나갈 수 없게 막음)
 *   - `useAuthFlowStore.pendingReagreeTermsList` 가 비어있을 때 자동 redirect 정책
 *
 * 참고: webAdmin `routes/auth/terms-reagree.tsx` — `isAuthenticated` 가드 + AuthLayout.
 *   appUser 는 단일 사용자 컨텍스트라 SafeAreaView + 헤더만으로 단순화.
 */
const TermsReagreeScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <AuthPageHeader title="약관 재동의" />
      <TermsReagreePage />
    </SafeAreaView>
  )
}
TermsReagreeScreen.displayName = 'TermsReagreeScreen'

export default TermsReagreeScreen
