import { Check } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as React from 'react'

import { cn } from '@/shared/lib/utils'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/primitives/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
export interface MultiSelectBoxItem {
  value: string
  label: string
}

export interface MultiSelectBoxProps {
  /**
   * 선택 가능한 항목들
   */
  items: MultiSelectBoxItem[]
  /**
   * 현재 선택된 값들 (배열)
   */
  value?: string[]
  /**
   * 값 변경 시 호출되는 콜백
   */
  onChange?: (value: string[]) => void
  /**
   * 버튼에 표시될 placeholder
   */
  placeholder?: string
  /**
   * 검색 기능 활성화 여부 (기본값: false)
   */
  enableSearch?: boolean
  /**
   * 검색 입력 필드의 placeholder
   */
  searchPlaceholder?: string
  /**
   * 검색 결과가 없을 때 표시될 텍스트
   */
  emptyText?: string
  /**
   * 버튼의 너비
   */
  width?: string
  /**
   * 비활성화 여부
   */
  disabled?: boolean
  /**
   * 커스텀 클래스명
   */
  className?: string
  /**
   * 에러 상태
   */
  error?: boolean
}

const MultiSelectBoxBase = React.forwardRef<
  HTMLButtonElement,
  MultiSelectBoxProps
>(({
  items,
  value = [],
  onChange,
  placeholder = 'Select...',
  enableSearch = false,
  searchPlaceholder = 'Search...',
  emptyText = 'No results found.',
  width = 'w-full',
  disabled = false,
  error = false,
}, ref) => {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const commandInputRef = useRef<HTMLInputElement>(null)
  const [triggerWidth, setTriggerWidth] = useState<number | undefined>()

  // 내부 ref와 외부 ref 병합
  useImperativeHandle(ref, () => triggerRef.current!)

  useEffect(() => {
    if (triggerRef.current) {
      setTriggerWidth(triggerRef.current.offsetWidth)
    }
  }, [open])

  // Popover 열릴 때 CommandInput 포커스 (cmdk 키보드 네비게이션 활성화)
  useEffect(() => {
    if (!open) return
    const id = setTimeout(() => commandInputRef.current?.focus(), 50)
    return () => clearTimeout(id)
  }, [open])

  const handleSelect = (currentValue: string) => {
    const isSelected = value.includes(currentValue)
    const newValue = isSelected
      ? value.filter((v) => v !== currentValue)
      : [...value, currentValue]
    onChange?.(newValue)
  }

  const getDisplayText = () => {
    if (value.length === 0) return placeholder

    const selectedLabels = items
      .filter((item) => value.includes(item.value))
      .map((item) => item.label)

    if (selectedLabels.length === 1) {
      return selectedLabels[0]
    }

    return `${selectedLabels[0]} 외 ${selectedLabels.length - 1}`
  }

  const triggerBorderClass = disabled
    ? 'border border-border bg-disabled text-disabled-foreground cursor-not-allowed'
    : error
      ? 'border border-danger text-foreground'
      : value.length > 0
        ? 'border border-primary-100 bg-primary-10 text-primary-100'
        : open
          ? '!border border-primary-gradient text-foreground'
          : 'border border-border text-foreground'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            width,
            'inline-flex h-10 items-center justify-between rounded-sm bg-white px-4 text-body-4 transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            triggerBorderClass
          )}
        >
          <span className={cn(value.length === 0 && 'text-disabled-foreground')}>
            {getDisplayText()}
          </span>        
          <img
            src="/images/common/icon_nav_arrow_down.svg"
            alt=""
            aria-hidden="true"
            className={cn(
              "transition-transform",
              open && "rotate-180",
              disabled && "opacity-50"
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        style={{
          minWidth: triggerWidth,
          width: 'max-content',
          maxWidth: 'min(calc(100vw - 2rem), 28rem)',
        }}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          // Portal 렌더 완료 후 포커스 (RAF 단일 호출로는 타이밍 이슈 발생)
          setTimeout(() => commandInputRef.current?.focus(), 0)
        }}
        className="pr-0.5 p-2 shadow-default"
      >
        <Command shouldFilter={enableSearch} loop>
          {/* cmdk #322: CommandInput 없으면 리스트 포커스/키보드 내비 동작 안 함. 검색 비활성화 시에도 시각적으로만 숨김.
              `as React.Ref<never>`: cmdk CommandInput ref 타입이 HTMLInputElement와 교차 타입으로 선언돼
              있어 TypeScript가 HTMLInputElement 직접 할당을 거부함 (#322 이슈 미해소). never 캐스트로 우회. */}
          {enableSearch ? (
            <CommandInput ref={commandInputRef as React.Ref<never>} placeholder={searchPlaceholder} />
          ) : (
            <CommandInput
              ref={commandInputRef as React.Ref<never>}
              placeholder={searchPlaceholder}
              bare
              aria-hidden
            />
          )}
          <CommandEmpty>{emptyText}</CommandEmpty>
          <CommandList className="max-h-[160px]">
            <CommandGroup>
              {items.map((item) => {
              const isSelected = value.includes(item.value)
              return (
                <CommandItem
                  key={item.value}
                  value={item.value}
                  aria-selected={isSelected}
                  onSelect={handleSelect}
                  className="relative flex cursor-default select-none items-center rounded-sm cursor-pointer outline-none hover:bg-disabled aria-selected:bg-accent aria-selected:text-accent-foreground h-10 text-body-5 py-2.5 px-3"
                >
                  <span
                    className={cn(
                      'mr-2 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border border-input [&_svg]:!h-[14px] [&_svg]:!w-[14px]',
                      isSelected && 'bg-primary border-primary text-primary-foreground'
                    )}
                  >
                    {isSelected && <Check className="h-[14px] w-[14px] text-white" strokeWidth={2.5} aria-hidden />}
                  </span>
                  {item.label}
                </CommandItem>
              )
            })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
})
MultiSelectBoxBase.displayName = "MultiSelectBox"
export const MultiSelectBox = React.memo(MultiSelectBoxBase)

