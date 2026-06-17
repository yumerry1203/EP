import { type ReactNode } from 'react'
import { View } from 'react-native'

import { cn } from '@/shared/lib/utils'
import { FieldError } from '@/shared/ui/field'
import { Text } from '@/shared/ui/text'
interface StepSectionProps {
  label: string
  errorMessage?: string
  children: ReactNode
  className?: string
}

export const StepSection = ({ label, errorMessage, children, className }: StepSectionProps) => {
  return (
    <View className={cn('flex-col', className)}>
      <Text variant="m-7" className="text-foreground mb-3">
        {label}
      </Text>
      {children}
      {errorMessage && <FieldError className="mt-2">{errorMessage}</FieldError>}
    </View>
  )
}

StepSection.displayName = 'StepSection'
