import { OrgChangePage } from '@/features/myinfo/org/ui/OrgChangePage'
import { DetailHeader } from '@/shared/ui/detail-header'

const OrgChangeScreen = () => {
  return (
    <>
      <DetailHeader title="조직 변경" />
      <OrgChangePage />
    </>
  )
}

OrgChangeScreen.displayName = 'OrgChangeScreen'

export default OrgChangeScreen
