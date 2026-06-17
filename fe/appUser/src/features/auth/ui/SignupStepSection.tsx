import { type ReactNode } from 'react'
import { View } from 'react-native'

import { cn } from '@/shared/lib/utils'
import { FieldError } from '@/shared/ui/field'
import { Text } from '@/shared/ui/text'
interface StepSectionProps {
  label: string
  /** Input이 아닌 필드(예: 성별)용 섹션 하단 에러 */
  errorMessage?: string
  /** 웹에서는 animate-in 사용. RN에서는 animated prop 무시 (LayoutAnimation으로 대체 가능) */
  animated?: boolean
  children: ReactNode
  className?: string
}

/**
 * 회원가입 각 스텝의 공통 섹션 컨테이너
 * - TextInput 은 `Input`의 `errorMessage`로 경고 표시(포커스 중 숨김)
 * - 라디오 등은 `errorMessage`를 섹션에 그대로 둠
 */
export const StepSection = ({
  label,
  errorMessage,
  children,
  className,
}: StepSectionProps) => {
  return (
    <View className={cn('flex-col', className)}>
      <Text variant="m-7" className="text-foreground mb-3">
        {label}
      </Text>
      {children}
      {errorMessage ? (
        <FieldError className="mt-2">{errorMessage}</FieldError>
      ) : null}
    </View>
  )
}

StepSection.displayName = 'StepSection'
