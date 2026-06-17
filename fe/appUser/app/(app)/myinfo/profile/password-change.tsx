import { PasswordChangePage } from '@/features/myinfo/password-change/ui/PasswordChangePage'
import { DetailHeader } from '@/shared/ui/detail-header'
const PasswordChangeScreen = () => {
  return (
    <>
      <DetailHeader title="비밀번호 변경" />
      <PasswordChangePage />
    </>
  )
}

PasswordChangeScreen.displayName = 'PasswordChangeScreen'

export default PasswordChangeScreen
