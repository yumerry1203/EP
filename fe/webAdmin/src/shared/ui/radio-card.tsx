import * as React from "react"

import { cn } from "@/shared/lib/utils"

export interface RadioCardItem {
  value: string
  label: string
  icon?: React.ReactNode
  iconActive?: React.ReactNode
  iconUrl?: string
  iconActiveUrl?: string
  iconClassName?: string
  description?: string
  disabled?: boolean
}

export interface RadioCardGroupProps {
  items: RadioCardItem[]
  value?: string
  onChange?: (value: string) => void
  columns?: 1 | 2 | 3 | 4
  className?: string
  itemClassName?: string
  disabled?: boolean
  'aria-labelledby'?: string
  variant?: string
  iconWidth?: number
  iconHeight?: number
}

// 그룹 내 포커스 가능한(disabled 아닌) 항목 인덱스 목록
const getFocusableIndexes = (items: RadioCardItem[], groupDisabled: boolean) =>
  items.reduce<number[]>((acc, item, idx) => {
    if (!item.disabled && !groupDisabled) acc.push(idx)
    return acc
  }, [])

const columnClasses = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
}

/**
 * RadioCardGroup
 *
 * 카드 스타일의 라디오 버튼 그룹
 * - 아이콘 + 라벨로 구성된 카드 형태
 * - 그리드 레이아웃 지원 (1~4열)
 */
export const RadioCardGroup = React.forwardRef<
  HTMLDivElement,
  RadioCardGroupProps
>(({
  items,
  value,
  onChange,
  columns = 2,
  className,
  itemClassName,
  disabled = false,
  variant,
  iconWidth = 32,
  iconHeight = 32,
  'aria-labelledby': ariaLabelledby,
}, ref) => {
  const focusableIndexes = getFocusableIndexes(items, disabled)
  const selectedIndex = items.findIndex((item) => item.value === value)
  const itemRefs = React.useRef<(HTMLDivElement | null)[]>([])

  // 화살표 키로 그룹 내 항목 간 이동 + DOM 포커스 이동 (표준 radiogroup 패턴)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    if (focusableIndexes.length === 0) return

    const currentPos = focusableIndexes.indexOf(
      focusableIndexes.find((i) => i === selectedIndex) ?? focusableIndexes[0]
    )
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
    const nextPos = (currentPos + delta + focusableIndexes.length) % focusableIndexes.length
    const nextIdx = focusableIndexes[nextPos]
    const nextItem = items[nextIdx]
    if (nextItem) {
      onChange?.(nextItem.value)
      itemRefs.current[nextIdx]?.focus()
    }
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      className={cn(
        'grid gap-2',
        columnClasses[columns],
        className
      )}
      onKeyDown={handleKeyDown}
    >
      {items.map((item, index) => {
        const isSelected = item.value === value
        // 선택된 항목 → tabIndex 0; 아무것도 선택되지 않으면 첫 번째 포커스 가능 항목 → 0
        const itemTabIndex =
          !item.disabled && !disabled && (isSelected || (!value && focusableIndexes[0] === index))
            ? 0
            : -1
        return (
          <RadioCardItem
            key={item.value}
            ref={(el) => { itemRefs.current[index] = el }}
            value={item.value}
            disabled={item.disabled || disabled}
            icon={item.icon}
            iconActive={item.iconActive}
            iconUrl={item.iconUrl}
            iconActiveUrl={item.iconActiveUrl}
            iconClassName={item.iconClassName}
            label={item.label}
            description={item.description}
            className={itemClassName}
            checked={isSelected}
            tabIndex={itemTabIndex}
            variant={variant}
            iconWidth={iconWidth}
            iconHeight={iconHeight}
            onSelect={() => !item.disabled && !disabled && onChange?.(item.value)}
          />
        )
      })}
    </div>
  )
})
RadioCardGroup.displayName = "RadioCardGroup"

interface RadioCardItemProps {
  value: string
  disabled?: boolean
  icon?: React.ReactNode
  iconActive?: React.ReactNode
  iconUrl?: string
  iconActiveUrl?: string
  iconClassName?: string
  label: string
  description?: string
  checked?: boolean
  className?: string
  variant?: string
  iconWidth?: number
  iconHeight?: number
  tabIndex?: number
  onSelect?: () => void
}

const RadioCardItem = React.forwardRef<HTMLDivElement, RadioCardItemProps>(({
  disabled,
  icon,
  iconActive,
  iconUrl,
  iconActiveUrl,
  iconClassName,
  label,
  description,
  checked,
  className,
  variant,
  iconWidth = 32,
  iconHeight = 32,
  tabIndex = 0,
  onSelect,
}, ref) => {
  const iconNode = icon ?? (iconUrl ? <img src={iconUrl} alt="" className={iconClassName} /> : null)
  const iconActiveNode = iconActive ?? (iconActiveUrl ? <img src={iconActiveUrl} alt="" className={iconClassName} /> : null)
  return (
    <div
      ref={ref}
      role="radio"
      aria-checked={checked}
      aria-disabled={disabled}
      // data-state 유지 — 기존 data-[state=checked]:* Tailwind 클래스 호환
      data-state={checked ? 'checked' : 'unchecked'}
      tabIndex={tabIndex}
      onClick={onSelect}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !disabled) {
          e.preventDefault()
          onSelect?.()
        }
      }}
      className={cn(
        "relative flex flex-col items-center justify-center py-4",
        "rounded-md transition-colors box-border",
        "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        "border border-border bg-background",
        variant === 'text' ?
          "data-[state=checked]:bg-primary-10 data-[state=checked]:border-primary rounded-md !py-2.5"
          : "data-[state=checked]:border-2 data-[state=checked]:border-primary-gradient",
        className,
        checked ? 'p-[calc(16px-1px)]' : 'p-4',
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      {/* 아이콘 */}
      {(iconNode || iconActiveNode) && (
        <div
          className="mb-1 flex items-center justify-center"
          style={{ width: iconWidth, height: iconHeight }}
        >
          {checked && iconActiveNode ? iconActiveNode : iconNode}
        </div>
      )}

      {/* 라벨 */}
      <div className={cn(
        "text-body-1 transition-colors",
        variant === 'text'
          ? checked
            ? "text-body-4 text-primary"
            : "text-body-4 text-gray-1"
          : (checked ? "text-foreground" : "text-disabled-foreground")
      )}>
        {label}
      </div>

      {/* 설명 (선택사항) */}
      {description && (
        <div className="mt-1 text-body-6 text-muted-foreground text-center">
          {description}
        </div>
      )}
    </div>
  )
})
RadioCardItem.displayName = 'RadioCardItem'
