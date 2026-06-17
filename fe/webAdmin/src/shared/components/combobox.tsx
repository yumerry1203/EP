/**
 * SelectBox (단일 선택)
 * - Popover + Command(cmdk) 기반. 접근성·키보드 네비게이션 준수.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/primitives/command"
import { Button } from "@/shared/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
export interface SelectBoxItem {
  value: string
  label: string
}

export interface SelectBoxProps {
  /** 선택 가능한 항목들 */
  items: readonly SelectBoxItem[]
  /** 현재 선택된 값 */
  value?: string
  /** 값 변경 시 호출되는 콜백 */
  onChange?: (value: string) => void
  /** 버튼에 표시될 placeholder */
  placeholder?: string
  /** 검색 기능 활성화 여부 (기본값: false) */
  enableSearch?: boolean
  /** 검색 입력 필드의 placeholder */
  searchPlaceholder?: string
  /** 검색 결과가 없을 때 표시될 텍스트 */
  emptyText?: string
  /** 버튼의 너비 */
  width?: string
  /** 비활성화 여부 */
  disabled?: boolean
  /** 커스텀 클래스명 */
  className?: string
  /** 사이즈 */
  size?: "sm" | "default" | "lg"
  /** 에러 상태 */
  error?: boolean
  /** 접근성용 aria-label (레이블 요소가 따로 없을 때) */
  ariaLabel?: string
  /** select box 트리거에 부여할 id (aria-labelledby 연결용) */
  id?: string
  /** listbox id — 동일 팝업 내 다중 SelectBox 시 aria-controls 중복 방지 */
  listboxId?: string
}

interface SelectBoxBaseProps extends SelectBoxProps {
  forwardedRef?: React.Ref<HTMLButtonElement>
}

const SelectBoxBase = ({
  items,
  value,
  onChange,
  placeholder = "Select...",
  enableSearch = false,
  searchPlaceholder = "Search...",
  emptyText = "No results found.",
  width = "w-full",
  disabled = false,
  size = "default",
  error = false,
  ariaLabel,
  id,
  listboxId: listboxIdProp,
  className,
  forwardedRef,
}: SelectBoxBaseProps) => {
  const generatedListboxId = React.useId()
  const listboxId = listboxIdProp ?? `${generatedListboxId}-select-box-listbox`
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const setTriggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      (triggerRef as React.MutableRefObject<HTMLButtonElement | null>).current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) (forwardedRef as React.MutableRefObject<HTMLButtonElement | null>).current = node
    },
    [forwardedRef]
  )
  const commandInputRef = useRef<HTMLInputElement>(null)
  const [triggerWidth, setTriggerWidth] = useState<number | undefined>()

  const [highlightedValue, setHighlightedValue] = useState(value ?? "")
  useEffect(() => {
    if (open) setHighlightedValue(value ?? "")
  }, [open, value])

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
    onChange?.(currentValue)
    setOpen(false)
  }

  const selectedItem = items.find((item) => item.value === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={setTriggerRef}
          id={id}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-label={ariaLabel ?? (selectedItem ? selectedItem.label : placeholder)}
          disabled={disabled}
          className={cn(
            width,
            "rounded-md text-body-1 flex items-center justify-between transition-colors bg-white border",
            className,
            disabled
              ? "bg-disabled text-disabled-foreground cursor-not-allowed border-border"
              : error
                ? "text-foreground border-danger"
                : cn(
                    "text-foreground",
                    open
                      ? size === "sm"
                        ? "border-primary-gradient"
                        : "border-2 border-primary-gradient"
                      : "border-border"
                  ),
            size === "sm" && "h-10 px-4 rounded-sm text-body-4",
            size === "default" && "h-14 px-6"
          )}
        >
          <span className={cn("truncate min-w-0", !selectedItem && "text-disabled-foreground")}>
            {selectedItem ? selectedItem.label : placeholder}
          </span>
          <img
            src="/images/common/icon_nav_arrow_down.svg"
            alt=""
            aria-hidden
            className={cn(
              "shrink-0 transition-transform",
              open && "rotate-180",
              disabled && "opacity-50"
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        style={{
          minWidth: triggerWidth,
          width: "max-content",
          maxWidth: "min(calc(100vw - 2rem), 28rem)",
        }}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          // Portal 렌더 완료 후 포커스 (RAF 단일 호출로는 타이밍 이슈 발생)
          setTimeout(() => commandInputRef.current?.focus(), 0)
        }}
        className="pr-0.5 p-2 shadow-default"
      >
        <Command
          shouldFilter={enableSearch}
          loop
          value={highlightedValue}
          onValueChange={setHighlightedValue}
        >
          {/* cmdk #322: CommandInput 없으면 리스트로 포커스/키보드 내비 동작 안 함. 검색 비활성화 시에도 시각적으로만 숨김.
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
          <CommandList
            id={listboxId}
            className={cn(
              size === "sm" ? "max-h-[160px]" : "max-h-[224px]"
            )}
          >
            <CommandGroup>
              {items.map((item) => (
                <CommandItem
                aria-selected={value === item.value}
                key={item.value}
                value={item.value}
                onSelect={() => handleSelect(item.value)}
                className={cn(
                  value === item.value && "text-primary",
                  size === "sm" && "h-10 text-body-5 py-2.5 px-3"
                )}
              >
                {item.label}
              </CommandItem>
            ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
SelectBoxBase.displayName = "SelectBox"

const SelectBoxWithRef = React.forwardRef<HTMLButtonElement, SelectBoxProps>(
  (props, ref) => <SelectBoxBase {...props} forwardedRef={ref} />
)
SelectBoxWithRef.displayName = "SelectBox"
export const SelectBox = React.memo(SelectBoxWithRef)

