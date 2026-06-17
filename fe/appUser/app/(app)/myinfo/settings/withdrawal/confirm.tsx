import { OrgWithdrawalConfirmPage } from '@/features/myinfo/org/ui/OrgWithdrawalConfirmPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const WithdrawalConfirmScreen = () => (
  <>
    <DetailHeader title="조직 탈퇴 신청 확인" />
    <OrgWithdrawalConfirmPage />
  </>
)
WithdrawalConfirmScreen.displayName = 'WithdrawalConfirmScreen'

export default WithdrawalConfirmScreen
