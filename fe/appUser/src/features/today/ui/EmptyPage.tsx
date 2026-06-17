import IconCalendarEmpty from '@assets/images/common/icon_calendar_empty.svg'
import * as React from 'react'
import { View } from 'react-native'

import { Text } from '@/shared/ui/text'
/**
 * TODAY — 일정이 없을 때의 빈 상태 화면 (피그마 F4)
 *
 * Calendar + 돋보기 합성 아이콘 (72x72)
 */
export const EmptyPage = () => {
  return (
    <View className="flex-1 items-center justify-center gap-6">
      <IconCalendarEmpty width={72} height={72} />
      <Text variant="m-8" className="text-gray-2">오늘 진행되는 행사가 없습니다.</Text>
    </View>
  )
}

EmptyPage.displayName = 'EmptyPage'
