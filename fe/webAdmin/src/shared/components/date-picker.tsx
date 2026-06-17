import "react-day-picker/style.css"

import { endOfDay, startOfDay } from "date-fns"
import { ko } from "date-fns/locale"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as React from "react"
import type { Matcher } from "react-day-picker"

import { isDateInSelectableRange } from '@/shared/lib/dateSelectableRange'
import { cn } from '@/shared/lib/utils'
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"

import { Calendar, type CalendarRef } from "./calendar"
const formatDate = (date: Date | undefined) => {
  if (!date) {
    return ""
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  
  return `${year}.${month}.${day}`
}
type InputSize = "sm" | "default"
export interface DatePickerProps {
  /** Input id — FieldLabel `htmlFor` 연결용 (기본값: "date") */
  id?: string
  placeholder?: string
  value?: Date
  onChange?: (date: Date | undefined) => void
  /** 팝오버가 닫힐 때 호출. RHF Controller `field.onBlur` 연결용 (mode: 'onBlur' 검증 트리거). */
  onBlur?: () => void
  className?: string
  size?: InputSize
  /** 검증 오류 시 빨간 테두리 */
  error?: boolean
  /** 선택 가능한 최소 일자(포함) */
  minDate?: Date
  /** 선택 가능한 최대 일자(포함) */
  maxDate?: Date
  /** 날짜 선택 즉시 반영하고 팝업 닫기 */
  applyOnSelect?: boolean
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(({
  id = "date",
  placeholder = "YYYY.MM.DD",
  value: controlledValue,
  onChange,
  onBlur,
  className,
  size,
  error = false,
  minDate,
  maxDate,
  applyOnSelect = false,
}, ref) => {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState<Date | undefined>(controlledValue)
  const [tempDate, setTempDate] = useState<Date | undefined>(controlledValue)
  const [month, setMonth] = useState<Date | undefined>(date)
  const [inputValue, setInputValue] = useState(formatDate(date))
  const [calendarView, setCalendarView] = useState<
    "day" | "year" | "month"
  >("day")
  const calendarRef = useRef<CalendarRef>(null)
  const [triggerFocused, setTriggerFocused] = useState(false)

  const isShellActive = !error && (open || triggerFocused)

  const disabledDays = useMemo<Matcher | Matcher[] | undefined>(() => {
    if (!minDate && !maxDate) return undefined
    const matchers: Matcher[] = []
    if (minDate) matchers.push({ before: startOfDay(minDate) })
    if (maxDate) matchers.push({ after: endOfDay(maxDate) })
    return matchers
  }, [minDate, maxDate])

  // 외부에서 value가 변경될 때 동기화 (controlledValue만 의존 - date 포함 시 내부 변경마다 effect 재실행)
  useEffect(() => {
    if (controlledValue !== date) {
      setDate(controlledValue)
      setTempDate(controlledValue)
      setMonth(controlledValue)
      setInputValue(formatDate(controlledValue))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- date 제외 의도적: controlledValue 단일 소스
  }, [controlledValue])

  const handleDateSelect = useCallback(
    (newDate: Date | undefined) => {
      if (newDate && !isDateInSelectableRange(newDate, minDate, maxDate)) return
      setTempDate(newDate)
      if (!applyOnSelect || calendarView !== 'day') return
      setDate(newDate)
      setInputValue(formatDate(newDate))
      onChange?.(newDate)
      setOpen(false)
    },
    [applyOnSelect, calendarView, onChange, minDate, maxDate]
  )

  const handleCancel = useCallback(() => {
    if (calendarView === "year" || calendarView === "month") {
      calendarRef.current?.cancelYearMonthSelection()
    } else {
      setTempDate(date)
      setMonth(date ?? tempDate ?? new Date())
      setOpen(false)
    }
  }, [date, tempDate, calendarView])

  const handleConfirm = useCallback(() => {
    if (calendarView === "year" || calendarView === "month") {
      calendarRef.current?.confirmYearMonthSelection()
    } else {
      if (!tempDate || !isDateInSelectableRange(tempDate, minDate, maxDate)) return
      setDate(tempDate)
      setInputValue(formatDate(tempDate))
      onChange?.(tempDate)
      setOpen(false)
    }
  }, [tempDate, onChange, calendarView, minDate, maxDate])

  const canConfirmDaySelection =
    calendarView === "day" &&
    tempDate != null &&
    isDateInSelectableRange(tempDate, minDate, maxDate)

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.value === "") {
        setDate(undefined)
        setTempDate(undefined)
        setInputValue("")
        onChange?.(undefined)
      }
    },
    [onChange]
  )

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setMonth(date ?? tempDate ?? new Date())
        setCalendarView("day")
        // 팝오버가 닫히는 시점 = 사용자 상호작용 종료. RHF onBlur 모드 검증 트리거.
        onBlur?.()
      }
      setOpen(nextOpen)
    },
    [date, tempDate, onBlur]
  )

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            aria-label={placeholder}
            aria-expanded={open}
            onFocus={() => setTriggerFocused(true)}
            onBlur={() => setTriggerFocused(false)}
            className="relative w-full cursor-pointer rounded-md border-0 bg-transparent p-0 text-left outline-none shadow-none focus-visible:outline-none focus-visible:ring-0"
          >
            <img 
              src="/images/common/icon_calendar.svg" 
              alt="" 
              aria-hidden
              className={cn("absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 z-10 pointer-events-none",
                size === 'sm' && "left-4"
              )}
            />
            <Input
              ref={ref}
              value={inputValue}
              onChange={handleInputChange}
              placeholder={placeholder}
              error={error}
              shellActive={isShellActive}
              className={cn(
                'bg-background w-full cursor-pointer focus-visible:outline-none focus-visible:ring-0',
                isShellActive
                  ? size === 'sm'
                    ? '!h-[38px] !pl-[47px] !pr-[15px] !py-[9px]'
                    : '!h-[54px] !pl-[59px] !pr-[23px] !py-[13px]'
                  : cn('!pl-[60px] !py-3.5', size === 'sm' && '!pl-12'),
              )}
              clearable
              readOnly
              size={size}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[404px] overflow-hidden p-0"
          align="start"
          sideOffset={8}
        >
          <div className="flex flex-col max-h-[var(--radix-popper-available-height)]">
            <div className="overflow-y-auto min-h-0 flex-1">
              <Calendar
                ref={calendarRef}
                mode="single"
                selected={tempDate}
                month={month}
                onMonthChange={setMonth}
                onSelect={handleDateSelect}
                onViewChange={setCalendarView}
                locale={ko}
                disabled={disabledDays}
              />
            </div>
            <div className="flex gap-2 p-6 pt-2 shrink-0">
              <Button
                type="button"
                variant="common"
                onClick={handleCancel}
                size="default"
                className={
                  calendarView === "year" || calendarView === "month"
                    ? "flex-1"
                    : "w-[10rem]"
                }
              >
                취소
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="default"
                className={
                  calendarView === "year" || calendarView === "month"
                    ? "flex-1"
                    : "w-full"
                }
                onClick={handleConfirm}
                disabled={
                  calendarView === "day" ? !canConfirmDaySelection : false
                }
              >
                {calendarView === "year" || calendarView === "month"
                  ? "확인"
                  : tempDate
                    ? `${formatDate(tempDate)} 선택`
                    : "선택"}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
})

DatePicker.displayName = "DatePicker"
