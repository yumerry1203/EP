import { TermsDocumentPage } from '@/features/myinfo/settings/ui/TermsDocumentPage'
import { DetailHeader } from '@/shared/ui/detail-header'

const PrivacyScreen = () => {
  return (
    <>
      <DetailHeader title="개인정보처리방침" />
      <TermsDocumentPage documentType="privacy" showLogo showCompanyInfo />
    </>
  )
}
PrivacyScreen.displayName = 'PrivacyScreen'

export default PrivacyScreen
