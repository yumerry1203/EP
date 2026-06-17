import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { formatYYYYMMDD } from '@/shared/lib/format'
import { toHref } from '@/shared/lib/router'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { Button } from '@/shared/ui/button'
import { Radio } from '@/shared/ui/radio'
import { Text } from '@/shared/ui/text'
/**
 * 아이디 선택 페이지
 * - 조회된 아이디 목록에서 선택 후 로그인
 * - authFlowStore.foundEmailList 에서 데이터 읽음 (api accountController 기준)
 */
export const SelectIdForm = () => {
  const foundEmailList = useAuthFlowStore((s) => s.foundEmailList)
  const clearFoundEmailList = useAuthFlowStore((s) => s.clearFoundEmailList)

  const [value, setValue] = useState('')

  const radioItems = foundEmailList.map((item) => ({
    value: item.email,
    label: item.email,
    description: `가입일  ${formatYYYYMMDD(item.regAt)}`,
  }))

  return (
    <BottomButtonLayout
      button={
        <Button
          size="lg"
          variant="gradient"
          className="w-full rounded-none"
          disabled={!value}
          onPress={() => {
            clearFoundEmailList()
            router.replace(toHref('/(auth)/login'))
          }}
        >
          로그인
        </Button>
      }
    >
      <View className="flex-col px-6 pt-2.5 pb-4">
        <Text variant="m-1" className="text-foreground">
          {'가입하신 아이디를 확인한 후\n로그인해 주세요'}
        </Text>

        <Radio
          value={value}
          onChange={setValue}
          items={radioItems}
          variant="list"
          className="mt-12"
        />
      </View>
    </BottomButtonLayout>
  )
}

SelectIdForm.displayName = 'SelectIdForm'
