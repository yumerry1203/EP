import { OrgWithdrawalPage } from '@/features/myinfo/org/ui/OrgWithdrawalPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const WithdrawalScreen = () => (
  <>
    <DetailHeader title="조직 탈퇴 신청" />
    <OrgWithdrawalPage />
  </>
)
WithdrawalScreen.displayName = 'WithdrawalScreen'

export default WithdrawalScreen
