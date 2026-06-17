import * as React from 'react'
import { View } from 'react-native'

import type { Option } from '@/features/event/types'
import { isDeadlinePassed } from '@/shared/lib/deadline'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

export interface OptionCardProps {
  item: Option
  /** 마감 전에만 호출됨 */
  onPressSelect?: () => void
}

export const OptionCard = ({ item, onPressSelect }: OptionCardProps) => {
  const deadlinePassed = isDeadlinePassed(item.deadlineYmd)
  const showAction = !deadlinePassed
  const hasSelection = Boolean(item.option)

  return (
    <View className="w-full rounded-xl border border-input bg-background p-5">
      <View className="flex-row items-start justify-between gap-3">
        <Text variant="m-6" className="flex-1 text-foreground">
          {item.title}
        </Text>
        {showAction ? (
          <Button
            variant="outline"
            size="sm"
            className="min-w-12 shrink-0 border-input"
            textClassName="text-gray-4"
            onPress={onPressSelect}
            accessibilityLabel={hasSelection ? '변경' : '선택'}
          >
            {hasSelection ? '변경' : '선택'}
          </Button>
        ) : null}
      </View>
      <Text
        variant={hasSelection ? 'm-6' : 'm-7'}
        className={cn('mt-4 text-gray-1', hasSelection && 'text-primary')}
      >
        {hasSelection ? item.option : '미선택'}
      </Text>
      <View className="mt-4 flex-row gap-3 rounded-lg bg-disabled px-4 py-2">
        <Text variant="m-11" className="text-gray-3">
          접수 마감일
        </Text>
        <Text variant="m-10" className="text-foreground">
          {item.date}
        </Text>
      </View>
    </View>
  )
}

OptionCard.displayName = 'OptionCard'
