import IconBack from '@assets/images/icons/icon_back.svg'
import { borderRadius, gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import * as React from 'react'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import type { OptionChoiceItem } from '@/features/event/types'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { isDeadlinePassed } from '@/shared/lib/deadline'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Text } from '@/shared/ui/text'
export interface EventDetailOptionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 카드 타이틀 (uniformCategoryName) */
  subtitle: string
  /** 접수 마감일 표시문 */
  deadlineDisplay: string
  /** 접수 마감일 YYYYMMDD — 마감 여부 판별에 사용 */
  deadlineYmd: string
  choices: OptionChoiceItem[]
  /** 현재 선택된 choice value (빈 문자열이면 미선택) */
  selectedValue: string
  onConfirm: (nextValue: string) => void
}

// ----------------------------------------------------------------
// Uniform 전용 인라인 드롭다운
// ----------------------------------------------------------------
interface UniformDropdownProps {
  choices: OptionChoiceItem[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/** Input gradient border와 동일한 두께 */
const GRADIENT_BORDER_WIDTH = 2

const UniformDropdown = ({ choices, value, onChange, disabled }: UniformDropdownProps) => {
  const [expanded, setExpanded] = useState(false)
  const selectedLabel = choices.find((c) => c.value === value)?.label

  return (
    <View>
      {/* 드롭다운 트리거 — expanded 시 gradient border */}
      <View
        style={{
          borderRadius: borderRadius.md,
          overflow: 'hidden',
          position: 'relative',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {expanded && !disabled && (
          <LinearGradient
            colors={[gradientColors.primary[0], gradientColors.primary[1]]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            pointerEvents="none"
            style={[StyleSheet.absoluteFillObject, { borderRadius: borderRadius.md }]}
          />
        )}
        <Pressable
          onPress={() => {
            if (disabled) return
            setExpanded((prev) => !prev)
          }}
          disabled={disabled}
          style={
            expanded && !disabled
              ? {
                  margin: GRADIENT_BORDER_WIDTH,
                  borderRadius: borderRadius.md - GRADIENT_BORDER_WIDTH,
                }
              : { borderRadius: borderRadius.md }
          }
          className={cn(
            'flex-row items-center justify-between bg-background px-4 py-3',
            !(expanded && !disabled) && 'rounded-md border border-input',
            disabled && 'bg-disabled'
          )}
          accessibilityRole="button"
          accessibilityLabel="단체복 선택"
          accessibilityState={{ disabled }}
        >
          <Text
            variant="m-8"
            className={cn('flex-1', selectedLabel ? 'text-foreground' : 'text-gray-1')}
          >
            {selectedLabel ?? '단체복을 선택해 주세요'}
          </Text>
          <IconBack
            width={14}
            height={14}
            style={{ transform: [{ rotate: expanded ? '90deg' : '-90deg' }] }}
          />
        </Pressable>
      </View>

      {/* 펼침 목록 */}
      {expanded && (
        <View className="mt-1 rounded-md border border-input bg-background">
          {choices.map((item) => {
            const isSelected = item.value === value
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  onChange(item.value)
                  setExpanded(false)
                }}
                className={cn('border-b border-input px-4 py-3', isSelected && 'bg-primary-10')}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={item.label}
              >
                <Text
                  variant={isSelected ? 'm-7' : 'm-8'}
                  className={cn(isSelected ? 'text-primary' : 'text-foreground')}
                >
                  {item.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      )}
    </View>
  )
}

UniformDropdown.displayName = 'UniformDropdown'

// ----------------------------------------------------------------
// 메인 컴포넌트
// ----------------------------------------------------------------

/**
 * 행사 상세 -- 단체복 카드에서 열리는 선택/변경 바텀시트
 *
 * uniform: 드롭다운(Pressable + 펼침/접힘) UI
 */
export const EventDetailOptionSheet = ({
  open,
  onOpenChange,
  subtitle,
  deadlineDisplay,
  deadlineYmd,
  choices,
  selectedValue,
  onConfirm,
}: EventDetailOptionSheetProps) => {
  const [draft, setDraft] = useState(selectedValue)
  const deadlinePassed = isDeadlinePassed(deadlineYmd)

  React.useEffect(() => {
    if (open) setDraft(selectedValue)
  }, [open, selectedValue])

  const confirmText = selectedValue ? '변경' : '선택'

  const handleConfirm = () => {
    if (!draft || deadlinePassed) return
    onConfirm(draft)
    onOpenChange(false)
  }

  return (
    <AppBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={subtitle}
      dynamicSizing
      confirmText={confirmText}
      confirmDisabled={!draft || deadlinePassed}
      onConfirm={handleConfirm}
    >
      <View className="px-6 pb-4 pt-1">
        <UniformDropdown
          choices={choices}
          value={draft}
          onChange={setDraft}
          disabled={deadlinePassed}
        />

        <View className="mt-3 flex-row items-center gap-3 self-stretch rounded-lg bg-disabled px-4 py-2">
          <Text variant="m-11" className="text-gray-3">
            접수 마감일
          </Text>
          <Text variant="m-10" className={deadlinePassed ? 'text-gray-1' : 'text-primary'}>
            {deadlineDisplay}
          </Text>
          {deadlinePassed && <Badge variant="danger">마감</Badge>}
        </View>
      </View>
    </AppBottomSheet>
  )
}

EventDetailOptionSheet.displayName = 'EventDetailOptionSheet'
