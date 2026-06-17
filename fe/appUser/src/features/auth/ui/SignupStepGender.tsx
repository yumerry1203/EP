import { Controller, type UseFormReturn } from 'react-hook-form'

import { useGenderOptions } from '@/entities/user/useGenderOptions'
import { RadioCardGroup } from '@/shared/ui/radio-card'

import type { Step2Data } from '../types'
import { StepSection } from './SignupStepSection'

interface StepGenderProps {
  form: UseFormReturn<Step2Data>
  onNext: () => void
  className?: string
}

/**
 * 회원가입 2단계: 성별 선택
 * - 선택 즉시 다음 스텝으로 이동 (onNext 호출)
 */
export const StepGender = ({ form, onNext, className }: StepGenderProps) => {
  const errorMessage = form.formState.errors.gender?.message
  const { options } = useGenderOptions({ valueType: 'ui' })

  return (
    <StepSection label="성별" errorMessage={errorMessage} className={className}>
      <Controller
        name="gender"
        control={form.control}
        render={({ field }) => (
          <RadioCardGroup
            items={options}
            value={field.value}
            columns={2}
            onChange={(value) => {
              field.onChange(value)
              onNext()
            }}
          />
        )}
      />
    </StepSection>
  )
}

StepGender.displayName = 'StepGender'
