/**
 * SingleComplete (타이핑 기반 단일 자동완성)
 * - items 기반 단일 선택 자동완성
 * - 정적 items 또는 onSearch(API) 모드, 키보드 네비게이션 지원
 * - 로직: useSingleComplete 훅, shared/lib/single-complete
 */
import { type VariantProps } from "class-variance-authority"
import { Loader2 ,X } from "lucide-react"
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import * as React from "react"

import { useSingleComplete } from "@/shared/hooks/useSingleComplete"
import {
  filterItemsByQuery,
  type SingleCompleteItem,
} from "@/shared/lib/single-complete"
import { cn } from "@/shared/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandItem,
  CommandList,
  CommandPrimitive,
} from "@/shared/primitives/command"
import { inputFieldVariants, inputWrapperVariants } from "@/shared/ui/styles/input.variants"

export interface SingleCompleteProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "type">,
    VariantProps<typeof inputWrapperVariants> {
  items?: SingleCompleteItem[]
  onSearch?: (query: string) => Promise<SingleCompleteItem[]>
  debounceMs?: number
  minChars?: number
  onSelectItem?: (item: SingleCompleteItem) => void
  clearable?: boolean
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  emptyText?: string
  loadingText?: string
  /** true: 포커스 직후 목록을 바로 보여줄지 여부 (기본: true) */
  showListOnFocus?: boolean
  /**
   * 엔터로 목록 항목 확정(cmdk)이 아닐 때 호출 — 예: 후보가 없거나 목록이 닫힌 뒤 검색 버튼과 동일 동작
   * IME 조합 중( isComposing )에는 호출하지 않음
   */
  onEnterCommit?: () => void
  /** 컴포넌트 너비 */
  width?: string
}

export const SingleComplete = React.memo(
  React.forwardRef<HTMLInputElement, SingleCompleteProps>(
    (
      {
        className,
        error,
        readOnly,
        disabled,
        size = "default",
        clearable = true,
        placeholder,
        items = [],
        onSearch,
        debounceMs = 300,
        minChars = 1,
        onSelectItem,
        width,
        value: controlledValue,
        onChange,
        onFocus,
        onBlur,
        emptyText = "검색 결과가 없습니다.",
        loadingText = "검색 중...",
        showListOnFocus = true,
        popover: _popover,
        onEnterCommit,
        onKeyDown: onKeyDownProp,
        ...props
      },
      ref
    ) => {
      const containerRef = useRef<HTMLDivElement>(null)
      const inputRef = useRef<HTMLInputElement>(null)
      const [open, setOpen] = useState(false)
      const [uncontrolledValue, setUncontrolledValue] = useState("")
      const blurTimerRef = useRef<number | null>(null)

      const isControlled = controlledValue !== undefined
      const displayValue = isControlled ? controlledValue ?? "" : uncontrolledValue

      const {
        normalizedItems,
        suggestions,
        loading,
        triggerSearch,
        clearSuggestions,
        isApiMode,
      } = useSingleComplete({
        items,
        onSearch,
        debounceMs,
        minChars,
      })

      const filtered = useMemo(() => {
        if (isApiMode) return suggestions
        return filterItemsByQuery(normalizedItems, displayValue)
      }, [isApiMode, suggestions, normalizedItems, displayValue])

      const setRef = useCallback(
        (node: HTMLInputElement | null) => {
          (inputRef as React.MutableRefObject<HTMLInputElement | null>).current =
            node
          if (typeof ref === "function") ref(node)
          else if (ref)
            (ref as React.MutableRefObject<HTMLInputElement | null>).current =
              node
        },
        [ref]
      )

      useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

      const hasError =
        error ??
        (props["aria-invalid"] === true ||
          props["aria-invalid"] === "true")

      const hasValue = displayValue.trim().length > 0
      const shouldShowClearable = clearable !== undefined ? clearable : !readOnly
      const showClearButton = hasValue && !disabled && shouldShowClearable

      const handleValueChange = useCallback(
        (v: string) => {
          if (!isControlled) setUncontrolledValue(v)
          onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLInputElement>)
          if (isApiMode) triggerSearch(v)
        },
        [isControlled, onChange, isApiMode, triggerSearch]
      )

      const handleSelect = useCallback(
        (item: {
          value: string
          label: string
          original: SingleCompleteItem
        }) => {
          if (!isControlled) setUncontrolledValue(item.label)
          onChange?.({
            target: { value: item.label },
          } as React.ChangeEvent<HTMLInputElement>)
          onSelectItem?.(item.original)
          setOpen(false)
          clearSuggestions()
          inputRef.current?.focus()
        },
        [isControlled, onChange, onSelectItem, clearSuggestions]
      )

      const handleClear = useCallback(() => {
        handleValueChange("")
        if (isApiMode) clearSuggestions()
        inputRef.current?.focus()
      }, [handleValueChange, isApiMode, clearSuggestions])

      const handleFocus = useCallback(
        (e: React.FocusEvent<HTMLInputElement>) => {
          setOpen(true)
          if (isApiMode && displayValue.trim().length >= minChars) {
            triggerSearch(displayValue.trim())
          }
          onFocus?.(e)
        },
        [onFocus, isApiMode, displayValue, minChars, triggerSearch]
      )

      const handleBlur = useCallback(() => {
        if (blurTimerRef.current) clearTimeout(blurTimerRef.current)
        blurTimerRef.current = window.setTimeout(() => setOpen(false), 150)
        onBlur?.({ target: inputRef.current } as React.FocusEvent<HTMLInputElement>)
      }, [onBlur])

      const handleInputKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLInputElement>) => {
          onKeyDownProp?.(e)
          if (e.defaultPrevented) return
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return
          if (!onEnterCommit) return

          const trimmed = displayValue.trim()
          if (!trimmed) {
            e.preventDefault()
            onEnterCommit()
            return
          }
          if (open && filtered.length > 0 && !loading) return
          e.preventDefault()
          onEnterCommit()
        },
        [onKeyDownProp, onEnterCommit, displayValue, open, filtered.length, loading]
      )

      useEffect(() => {
        return () => {
          if (blurTimerRef.current) clearTimeout(blurTimerRef.current)
        }
      }, [])

      useEffect(() => {
        if (!open) return
        const handleClickOutside = (e: MouseEvent) => {
          const target = e.target as Node
          if (containerRef.current?.contains(target)) return
          setOpen(false)
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
      }, [open])

      return (
        <div ref={containerRef} className="relative">
          <Command
            shouldFilter={false}
            loop
            className="flex w-full flex-col overflow-visible"
          >
            <div className="relative flex w-full items-center">
              <div
                className={cn(
                  inputWrapperVariants({ error: hasError, size }),
                  "min-w-0 flex-1"
                )}
              >
                <div className="relative">
                  <CommandPrimitive.Input
                    ref={setRef}
                    value={displayValue}
                    onValueChange={handleValueChange}
                    placeholder={placeholder}
                    readOnly={readOnly}
                    disabled={disabled}
                    tabIndex={readOnly ? -1 : undefined}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onKeyDown={handleInputKeyDown}
                    style={{ width }}
                    className={cn(
                      inputFieldVariants({ size }),
                      "pr-[90px]",
                      !hasError && "group-focus-within/input-wrap:!pr-[89px]",
                      className
                    )}
                    role="combobox"
                    aria-expanded={
                      open &&
                      (showListOnFocus ||
                        displayValue.trim().length >= minChars ||
                        loading)
                    }
                    aria-autocomplete="list"
                    aria-controls={open ? "single-complete-listbox" : undefined}
                    {...props}
                  />
                  {showClearButton && (
                    <div
                      className={cn(
                        "absolute top-1/2 -translate-y-1/2 flex items-center right-[60px]",
                      )}
                    >
                      <button
                        type="button"
                        onClick={handleClear}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-point-gray transition-colors hover:bg-point-gray/80"
                        aria-label="입력 지우기"
                        tabIndex={-1}
                      >
                        <X className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  )}
                  <div
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 flex items-center",
                      "right-6 group-focus-within/input-wrap:right-[23px]"
                    )}
                  >
                    <img src="/images/icons/icon_search_black.svg" alt="search" />
                  </div>
                </div>
              </div>
            </div>
            {open &&
              (loading ||
                displayValue.trim().length >= minChars ||
                (showListOnFocus && displayValue.trim().length < minChars)) && (
              <div
                className={cn(
                  "absolute left-0 top-full z-dropdown mt-1 w-full rounded-md bg-white shadow-default p-2",
                  "animate-in fade-in-0 zoom-in-95"
                )}
              >
                <CommandList
                  id="single-complete-listbox"
                  role="listbox"
                  className="max-h-[224px]"
                >
                  {loading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-3.5 text-body-2 text-gray-2">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>{loadingText}</span>
                    </div>
                  ) : (
                    <>
                      <CommandEmpty className="px-4 py-3.5 text-body-2 text-gray-2">
                        {emptyText}
                      </CommandEmpty>
                      {filtered.map((item, idx) => (
                        <CommandItem
                          key={`${item.value}-${idx}`}
                          value={item.value}
                          onSelect={() => handleSelect(item)}
                          className={cn(
                            "relative flex cursor-default select-none items-center rounded-sm px-4 py-3.5 text-body-2 text-gray-3 outline-none",
                            "hover:bg-disabled data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                          )}
                        >
                          {typeof item.original === "string" ||
                          !item.original.category ? (
                            item.label
                          ) : (
                            <div className="flex gap-3">
                              <span className="text-body-3">
                                {item.original.category === "name"
                                  ? "행사명"
                                  : "행사코드"}
                              </span>
                              <span className="text-body-5 text-gray-3">
                                {item.label}
                              </span>
                            </div>
                          )}
                        </CommandItem>
                      ))}
                    </>
                  )}
                </CommandList>
              </div>
            )}
          </Command>
        </div>
      )
    }
  )
)
SingleComplete.displayName = "SingleComplete"
