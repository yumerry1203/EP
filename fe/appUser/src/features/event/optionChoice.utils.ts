import type { Option, OptionChoiceItem } from '@/features/event/types'

/** 목 데이터 `option` 문자열(라벨 또는 value) → choice value */
export const choiceValueFromStoredOption = (
  row: Option,
  fallbackChoices: OptionChoiceItem[],
): string => {
  const choices = row.choices ?? fallbackChoices
  if (!row.option) return ''
  const byLabel = choices.find((c) => c.label === row.option)
  if (byLabel) return byLabel.value
  const byVal = choices.find((c) => c.value === row.option)
  return byVal?.value ?? ''
}

/** choice value → 카드에 보일 라벨 */
export const labelFromChoiceValue = (
  choices: OptionChoiceItem[],
  value: string,
): string =>  {
  if (!value) return ''
  return choices.find((c) => c.value === value)?.label ?? ''
}
