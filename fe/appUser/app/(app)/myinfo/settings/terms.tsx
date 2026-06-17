import { TermsDocumentPage } from '@/features/myinfo/settings/ui/TermsDocumentPage'
import { DetailHeader } from '@/shared/ui/detail-header'

const TermsScreen = () => {
  return (
    <>
      <DetailHeader title="이용약관" />
      <TermsDocumentPage documentType="terms" />
    </>
  )
}
TermsScreen.displayName = 'TermsScreen'

export default TermsScreen
