import 'react-day-picker/style.css'

import { endOfDay, isSameDay, startOfDay } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as React from 'react'
import type { DateRange, Matcher } from 'react-day-picker'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

import { Calendar, type CalendarRef } from './calendar'
const formatDate = (date: Date | undefined) => {
  if (!date) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}.${month}.${day}`
}

const formatDateRange = (range: DateRange | undefined) => {
  if (!range?.from) {
    return ''
  }

  if (!range.to) {
    return formatDate(range.from)
  }

  return `${formatDate(range.from)} ~ ${formatDate(range.to)}`
}
type InputSize = 'sm' | 'default'
export interface DateRangePickerProps {
  placeholder?: string
  value?: DateRange
  onChange?: (range: DateRange | undefined) => void
  className?: string
  size?: InputSize
  /** 검증 오류 시 빨간 테두리 */
  error?: boolean
  /** 선택 가능한 최소 일자(포함) */
  minDate?: Date
  /** 선택 가능한 최대 일자(포함) */
  maxDate?: Date
  /** react-hook-form 등: 팝오버가 닫힐 때 blur와 동일하게 검증 트리거 */
  onBlur?: () => void
}

export const DateRangePicker = React.forwardRef<HTMLDivElement, DateRangePickerProps>(
  (
    {
      placeholder = 'YYYY.MM.DD - YYYY.MM.DD',
      value: controlledValue,
      onChange,
      className,
      size,
      error = false,
      minDate,
      maxDate,
      onBlur,
    },
    ref
  ) => {
    const [open, setOpen] = useState(false)
    const [range, setRange] = useState<DateRange | undefined>(controlledValue)
    const [tempRange, setTempRange] = useState<DateRange | undefined>(controlledValue)
    const [month, setMonth] = useState<Date | undefined>(range?.from)
    const [inputValue, setInputValue] = useState(formatDateRange(range))
    const [calendarView, setCalendarView] = useState<'day' | 'year' | 'month'>('day')
    const [triggerFocused, setTriggerFocused] = useState(false)
    const isShellActive = !error && (open || triggerFocused)
    /**
     * 라이브러리가 첫 클릭에서 from만 주거나(from만 있는 단계),
     * 같은 날을 두 번째 클릭으로 확정하는 등 “중간 선택”을 거친 경우 true.
     * 첫 클릭만으로 from/to가 같은 날로 채워진 경우와 구분하기 위함.
     */
    const [sawIncompleteRange, setSawIncompleteRange] = useState(false)
    const calendarRef = useRef<CalendarRef>(null)
    const onBlurRef = useRef(onBlur)
    const wasOpenRef = useRef(false)
    onBlurRef.current = onBlur

    useEffect(() => {
      if (wasOpenRef.current && !open) {
        onBlurRef.current?.()
      }
      wasOpenRef.current = open
    }, [open])

    const disabledDays = useMemo<Matcher | Matcher[] | undefined>(() => {
      if (!minDate && !maxDate) return undefined
      const matchers: Matcher[] = []
      if (minDate) matchers.push({ before: startOfDay(minDate) })
      if (maxDate) matchers.push({ after: endOfDay(maxDate) })
      return matchers
    }, [minDate, maxDate])

    // 외부 value 동기화 — 날짜 값 기준 비교(객체 참조·매 렌더 인라인 value 방지)
    useEffect(() => {
      const controlledFrom = controlledValue?.from?.getTime()
      const controlledTo = controlledValue?.to?.getTime()
      const rangeFrom = range?.from?.getTime()
      const rangeTo = range?.to?.getTime()
      if (controlledFrom === rangeFrom && controlledTo === rangeTo) return
      // confirm 직후 부모 setValue 반영 전: 로컬 확정 범위를 빈 controlled로 덮어쓰지 않음
      if (controlledFrom == null && controlledTo == null && rangeFrom != null && rangeTo != null) {
        return
      }
      setRange(controlledValue)
      setTempRange(controlledValue)
      setMonth(controlledValue?.from)
      setInputValue(formatDateRange(controlledValue))
    }, [controlledValue, range?.from, range?.to])

    useEffect(() => {
      if (!open) return
      setSawIncompleteRange(Boolean(range?.from && range?.to == null))
    }, [open, range?.from, range?.to])

    const handleRangeSelect = useCallback(
      (newRange: DateRange | undefined, triggerDate?: Date) => {
        // react-day-picker v9: 같은 날 재클릭은 "전체 해제"로 동작 —
        // 단일일(from=to) 상태에서 그 날을 다시 클릭한 경우는 단일일 확정 의도로 보고 선택을 유지한다.
        // (해제는 입력 clear(X)·취소 버튼으로 가능)
        if (
          !newRange?.from &&
          triggerDate &&
          tempRange?.from &&
          tempRange.to &&
          isSameDay(tempRange.from, tempRange.to) &&
          isSameDay(tempRange.from, triggerDate)
        ) {
          setSawIncompleteRange(true)
          return
        }
        setTempRange(newRange)
        if (!newRange?.from) {
          setSawIncompleteRange(false)
        } else if (newRange.to == null) {
          setSawIncompleteRange(true)
        }
      },
      [tempRange]
    )

    const handleCancel = useCallback(() => {
      if (calendarView === 'year' || calendarView === 'month') {
        calendarRef.current?.cancelYearMonthSelection()
      } else {
        setTempRange(range)
        setMonth(range?.from ?? tempRange?.from ?? new Date())
        setOpen(false)
      }
    }, [range, tempRange?.from, calendarView])

    const handleConfirm = useCallback(() => {
      if (calendarView === 'year' || calendarView === 'month') {
        calendarRef.current?.confirmYearMonthSelection()
      } else {
        onChange?.(tempRange)
        setRange(tempRange)
        setInputValue(formatDateRange(tempRange))
        setOpen(false)
      }
    }, [tempRange, onChange, calendarView])

    const handleOpenChange = useCallback(
      (nextOpen: boolean) => {
        if (!nextOpen) {
          setMonth(range?.from ?? tempRange?.from ?? new Date())
          setCalendarView('day')
        }
        setOpen(nextOpen)
      },
      [range?.from, tempRange?.from]
    )

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.value === '') {
          setRange(undefined)
          setTempRange(undefined)
          setInputValue('')
          onChange?.(undefined)
        }
      },
      [onChange]
    )

    const getButtonText = () => {
      if (calendarView === 'year' || calendarView === 'month') {
        return '확인'
      }
      if (!tempRange?.from) {
        return '선택'
      }
      if (!tempRange.to) {
        return `${formatDate(tempRange.from)} 선택`
      }
      return `${formatDate(tempRange.from)} ~ ${formatDate(tempRange.to)} 선택`
    }

    const rangeConnectorComplete =
      tempRange?.from != null &&
      tempRange.to != null &&
      (sawIncompleteRange ||
        (range?.from != null && range?.to != null) ||
        !isSameDay(tempRange.from, tempRange.to))

    return (
      <div ref={ref} className={className}>
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="날짜 범위 선택"
              aria-expanded={open}
              onFocus={() => setTriggerFocused(true)}
              onBlur={() => setTriggerFocused(false)}
              className="relative w-full cursor-pointer rounded-md border-0 bg-transparent p-0 text-left shadow-none outline-none focus-visible:outline-none focus-visible:ring-0"
            >
              <img
                src="/images/common/icon_calendar.svg"
                alt=""
                aria-hidden
                className={cn(
                  'pointer-events-none absolute left-6 top-1/2 z-10 h-6 w-6 -translate-y-1/2',
                  size === 'sm' && 'left-4'
                )}
              />
              <Input
                id="date-range"
                value={inputValue}
                onChange={handleInputChange}
                placeholder={placeholder}
                error={error}
                shellActive={isShellActive}
                className={cn(
                  'w-full cursor-pointer bg-background !py-3.5 !pl-[60px] focus-visible:outline-none focus-visible:ring-0',
                  isShellActive
                    ? size === 'sm'
                      ? '!h-[38px] !py-[9px] !pl-[47px] !pr-[15px]'
                      : '!h-[54px] !py-[13px] !pl-[59px] !pr-[23px]'
                    : cn('!py-3.5 !pl-[60px]', size === 'sm' && '!pl-12')
                )}
                clearable
                readOnly
                size={size}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[404px] overflow-hidden p-0" align="start" sideOffset={8}>
            <div className="flex max-h-[var(--radix-popper-available-height)] flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto">
                <Calendar
                  ref={calendarRef}
                  mode="range"
                  selected={tempRange}
                  month={month}
                  onMonthChange={setMonth}
                  onSelect={handleRangeSelect}
                  onViewChange={setCalendarView}
                  locale={ko}
                  numberOfMonths={1}
                  disabled={disabledDays}
                  className={rangeConnectorComplete ? 'range-complete' : undefined}
                />
              </div>
              <div className="flex shrink-0 gap-2 p-6 pt-2">
                <Button
                  type="button"
                  variant="common"
                  onClick={handleCancel}
                  size="default"
                  className={
                    calendarView === 'year' || calendarView === 'month' ? 'flex-1' : 'w-[100px]'
                  }
                >
                  취소
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  className={
                    calendarView === 'year' || calendarView === 'month' ? 'flex-1' : 'w-full'
                  }
                  onClick={handleConfirm}
                  disabled={calendarView === 'day' ? !tempRange?.from : false}
                >
                  {getButtonText()}
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    )
  }
)

DateRangePicker.displayName = 'DateRangePicker'
