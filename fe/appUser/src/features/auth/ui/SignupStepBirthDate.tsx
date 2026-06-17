import IconCalendar from '@assets/images/common/icon_calendar.svg'
import { Pressable } from 'react-native'

import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'

import { StepSection } from './SignupStepSection'

interface StepBirthDateProps {
  /** YYYYMMDD 또는 YYYY.MM.DD 형식 값 (빈 문자열이면 placeholder) */
  value: string
  /** 트리거 클릭 → 캘린더 모달 호출 (picker 는 후속 작업) */
  onPress: () => void
  className?: string
  /** 폼 에러 메시지 */
  errorMessage?: string
}

/**
 * 회원가입 (신규): 생년월일 선택 트리거.
 * - StepSection + Pressable + calendar icon
 * - 클릭 시 onPress 콜백 (캘린더 모달은 부모에서 렌더)
 */
export const StepBirthDate = ({
  value,
  onPress,
  className,
  errorMessage,
}: StepBirthDateProps) => {
  const hasValue = value.length > 0
  const displayText = hasValue ? formatBirthDateDisplay(value) : 'YYYY.MM.DD'

  return (
    <StepSection label="생년월일" errorMessage={errorMessage} className={className}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="생년월일 선택"
        className={cn(
          'flex-row items-center gap-3 h-14 px-6 bg-background border rounded-md',
          errorMessage ? 'border-danger' : 'border-input',
        )}
      >
        <IconCalendar width={24} height={24} />
        <Text
          variant={hasValue ? 'm-7' : 'm-8'}
          className={cn('flex-1', hasValue ? 'text-foreground' : 'text-gray-1')}
        >
          {displayText}
        </Text>
      </Pressable>
    </StepSection>
  )
}

StepBirthDate.displayName = 'StepBirthDate'

/**
 * 저장 포맷(YYYYMMDD) ↔ 표시 포맷(YYYY.MM.DD) 변환.
 * 이미 점 포함된 값은 그대로 통과.
 */
const formatBirthDateDisplay = (raw: string): string => {
  if (raw.includes('.')) return raw
  if (raw.length === 8) {
    return `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)}`
  }
  return raw
}
