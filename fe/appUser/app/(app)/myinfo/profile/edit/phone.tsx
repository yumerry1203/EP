import { View } from 'react-native'

import { PhoneChangePage } from '@/features/myinfo/phone-change/ui/PhoneChangePage'
import { DetailHeader } from '@/shared/ui/detail-header'
const PhoneChangeScreen = () => {
  return (
    <View className="flex-1 bg-background">
      <DetailHeader title="휴대전화번호 변경" />
      <PhoneChangePage />
    </View>
  )
}
PhoneChangeScreen.displayName = 'PhoneChangeScreen'

export default PhoneChangeScreen
