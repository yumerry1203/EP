import "react-day-picker/style.css"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
import * as React from "react"
import { type CalendarMonth,DayPicker, useNavigation } from "react-day-picker"

import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
type CalendarView = "day" | "year" | "month"

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, "0") + "월"
)

const isSunday = (date: Date) => date.getDay() === 0

interface YearGridProps {
  baseYear: number
  pendingYear: number
  onSelect: (year: number) => void
  onPrev: () => void
  onNext: () => void
}

const YearGrid = ({ baseYear, pendingYear, onSelect, onPrev, onNext }: YearGridProps) => {
  const startYear = Math.floor(baseYear / 12) * 12
  const years = Array.from({ length: 12 }, (_, i) => startYear + i)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-center gap-6">
        <Button
          type="button"
          variant="ghost"
          size="default"
          className="size-11 p-0"
          onClick={onPrev}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <div className="flex-1 text-center text-title-6 font-semibold">
          연도 선택
        </div>
        <Button
          type="button"
          variant="ghost"
          size="default"
          className="size-11 p-0"
          onClick={onNext}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2 max-h-[280px] overflow-y-auto">
        {years.map((year) => {
          const isSelected = year === pendingYear
          return (
            <button
              key={year}
              type="button"
              onClick={() => onSelect(year)}
              className={cn(
                "flex items-center justify-center p-2 rounded-md text-body-1 h-[60px] min-h-[44px] transition-colors border border-input",
                isSelected
                  ? "bg-primary-100 text-primary-foreground border-primary-100"
                  : "bg-background hover:bg-primary-20 text-foreground hover:border-primary-20"
              )}
            >
              {year}년
            </button>
          )
        })}
      </div>
    </div>
  )
}
YearGrid.displayName = "Calendar.YearGrid"

interface MonthGridProps {
  year: number
  pendingMonth: number
  pendingMonthYear: number
  onSelect: (month: number, year: number) => void
  onPrev: () => void
  onNext: () => void
}

const MonthGrid = ({ year, pendingMonth, pendingMonthYear, onSelect, onPrev, onNext }: MonthGridProps) => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-center gap-6">
        <Button
          type="button"
          variant="ghost"
          size="default"
          className="size-11 p-0"
          onClick={onPrev}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <div className="flex-1 text-center text-title-6 font-semibold">
          {year}년
        </div>
        <Button
          type="button"
          variant="ghost"
          size="default"
          className="size-11 p-0"
          onClick={onNext}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {MONTHS.map((label, i) => {
          const month = i + 1
          const isSelected = month === pendingMonth && year === pendingMonthYear
          return (
            <button
              key={month}
              type="button"
              onClick={() => onSelect(month, year)}
              className={cn(
                "flex items-center justify-center p-2 rounded-md text-body-1 h-[60px] min-h-[44px] transition-colors border border-input",
                isSelected
                  ? "bg-primary-100 text-primary-foreground border-primary-100"
                  : "bg-background hover:bg-primary-20 text-foreground hover:border-primary-20"
              )}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
MonthGrid.displayName = "Calendar.MonthGrid"

interface DayCaptionWithPickerProps {
  calendarMonth: CalendarMonth
  onYearClick: () => void
  onMonthClick: () => void
}

const DayCaptionWithPicker = ({ calendarMonth, onYearClick, onMonthClick }: DayCaptionWithPickerProps) => {
  const { previousMonth, nextMonth, goToMonth } = useNavigation()
  const d = calendarMonth.date

  const handlePrev = () => {
    if (previousMonth) goToMonth(previousMonth)
  }
  const handleNext = () => {
    if (nextMonth) goToMonth(nextMonth)
  }

  return (
    <div className="flex items-center justify-between mb-4">
      <button
        type="button"
        className="flex items-center justify-center size-11 p-0 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
        onClick={handlePrev}
        disabled={!previousMonth}
        aria-label="이전 달"
      >
        <img src="/images/common/icon_back.svg" alt="" className="size-4" aria-hidden />
      </button>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onYearClick}
          className="flex items-center gap-1 rounded-md px-1 py-0.5 text-title-6 text-foreground hover:bg-muted transition-colors"
        >
          {d.getFullYear()}년
          <img src="/images/common/icon_calendar_arrow_down.svg" alt="" className="size-5 shrink-0" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onMonthClick}
          className="flex items-center gap-4 rounded-md px-1 py-0.5 text-title-6 text-foreground hover:bg-muted transition-colors"
        >
          {String(d.getMonth() + 1).padStart(2, "0")}월
          <img src="/images/common/icon_calendar_arrow_down.svg" alt="" className="size-5 shrink-0" aria-hidden />
        </button>
      </div>
      <button
        type="button"
        className="flex items-center justify-center size-11 p-0 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
        onClick={handleNext}
        disabled={!nextMonth}
        aria-label="다음 달"
      >
        <img src="/images/common/icon_back.svg" alt="" className="size-4 scale-x-[-1]" aria-hidden />
      </button>
    </div>
  )
}
DayCaptionWithPicker.displayName = "DayCaptionWithPicker"

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  onViewChange?: (view: CalendarView) => void
}

export interface CalendarRef {
  confirmYearMonthSelection: () => void
  cancelYearMonthSelection: () => void
  view: CalendarView
}

const Calendar = React.forwardRef<CalendarRef, CalendarProps>(
  (
    {
      className,
      classNames,
      showOutsideDays = true,
      month,
      onMonthChange,
      onViewChange,
      ...props
    },
    ref
  ) => {
  const displayMonth = useMemo(
    () => month ?? new Date(),
    [month]
  )
  const [view, setView] = useState<CalendarView>("day")
  const [yearRangeBase, setYearRangeBase] = useState(
    displayMonth.getFullYear()
  )
  const [pendingYear, setPendingYear] = useState(displayMonth.getFullYear())
  const [pendingMonth, setPendingMonth] = useState(
    displayMonth.getMonth() + 1
  )
  const [pendingMonthYear, setPendingMonthYear] = useState(
    displayMonth.getFullYear()
  )

  const setViewAndNotify = useCallback(
    (v: CalendarView) => {
      setView(v)
      onViewChange?.(v)
    },
    [onViewChange]
  )

  useImperativeHandle(
    ref,
    () => ({
      confirmYearMonthSelection: () => {
        if (view === "year") {
          const newDate = new Date(displayMonth)
          newDate.setFullYear(pendingYear)
          onMonthChange?.(newDate)
          setViewAndNotify("day")
        } else if (view === "month") {
          const newDate = new Date(pendingMonthYear, pendingMonth - 1, 1)
          onMonthChange?.(newDate)
          setViewAndNotify("day")
        }
      },
      cancelYearMonthSelection: () => {
        setPendingYear(displayMonth.getFullYear())
        setPendingMonth(displayMonth.getMonth() + 1)
        setPendingMonthYear(displayMonth.getFullYear())
        setViewAndNotify("day")
      },
      view,
    }),
    [view, pendingYear, pendingMonth, pendingMonthYear, displayMonth, onMonthChange, setViewAndNotify]
  )

  useEffect(() => {
    onViewChange?.(view)
  }, [view, onViewChange])

  const handleYearSelect = useCallback((year: number) => {
    setPendingYear(year)
  }, [])

  const handleMonthSelect = useCallback((monthNum: number, yearNum: number) => {
    setPendingMonth(monthNum)
    setPendingMonthYear(yearNum)
  }, [])

  const yearPrev = useCallback(() => {
    setYearRangeBase((prev) => prev - 12)
  }, [])

  const yearNext = useCallback(() => {
    setYearRangeBase((prev) => prev + 12)
  }, [])

  const monthYearPrev = useCallback(() => {
    const d = new Date(displayMonth)
    d.setFullYear(d.getFullYear() - 1)
    onMonthChange?.(d)
  }, [displayMonth, onMonthChange])

  const monthYearNext = useCallback(() => {
    const d = new Date(displayMonth)
    d.setFullYear(d.getFullYear() + 1)
    onMonthChange?.(d)
  }, [displayMonth, onMonthChange])

  const onYearClick = useCallback(
    () => setViewAndNotify("year"),
    [setViewAndNotify]
  )
  const onMonthClick = useCallback(
    () => setViewAndNotify("month"),
    [setViewAndNotify]
  )

  const MonthCaptionComponent = useCallback(
    (captionProps: { calendarMonth: CalendarMonth }) => (
      <DayCaptionWithPicker
        calendarMonth={captionProps.calendarMonth}
        onYearClick={onYearClick}
        onMonthClick={onMonthClick}
      />
    ),
    [onYearClick, onMonthClick]
  )

  const EmptyNav = useCallback(() => <></>, [])

  const dayPickerClassNames = useMemo(
    () => ({
      months: "w-full",
      month: "w-full space-y-12",
      month_grid: "w-full",
      weekdays:
        "grid grid-cols-7 mb-6 border-b border-input pb-4 [&>*:first-child]:text-danger",
      weekday: "text-body-4 text-center h-[20px] flex items-center justify-center",
      week: "calendar-week flex mb-2 [&>*:first-child]:text-danger",
      day: "relative p-0 m-0 text-center text-body-4 flex-1 h-[44px] w-[44px] flex items-center justify-center",
      day_button: "relative w-[44px] h-full rounded-full",
      selected: "selected-day",
      today: "today-day",
      range_start: "range-start",
      range_end: "range-end",
      range_middle: "range-middle",
      /** spill(이전·다음 달) 날짜 — disabled와 분리. 회색 처리 시 선택 가능한 spill까지 막힌 것처럼 보임 */
      outside: "",
      disabled:
        "calendar-day-disabled [&_button]:pointer-events-none [&_button]:cursor-not-allowed [&_button]:text-muted-foreground [&_button]:opacity-30",
      hidden: "invisible",
      ...classNames,
    }),
    [classNames]
  )

  useEffect(() => {
    if (view === "year") {
      setYearRangeBase(displayMonth.getFullYear())
      setPendingYear(displayMonth.getFullYear())
    }
  }, [view, displayMonth])

  const prevViewRef = useRef<CalendarView>("day")
  useEffect(() => {
    if (view === "month" && prevViewRef.current !== "month") {
      setPendingMonth(displayMonth.getMonth() + 1)
      setPendingMonthYear(displayMonth.getFullYear())
    }
    prevViewRef.current = view
  }, [view, displayMonth])

  if (view === "year") {
    return (
      <div className={cn("p-6 w-full", className)}>
        <YearGrid
          baseYear={yearRangeBase}
          pendingYear={pendingYear}
          onSelect={handleYearSelect}
          onPrev={yearPrev}
          onNext={yearNext}
        />
      </div>
    )
  }

  if (view === "month") {
    return (
      <div className={cn("p-6 w-full", className)}>
        <MonthGrid
          year={displayMonth.getFullYear()}
          pendingMonth={pendingMonth}
          pendingMonthYear={pendingMonthYear}
          onSelect={handleMonthSelect}
          onPrev={monthYearPrev}
          onNext={monthYearNext}
        />
      </div>
    )
  }

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      month={displayMonth}
      onMonthChange={onMonthChange}
      className={cn("p-4 w-full h-full", className)}
      classNames={dayPickerClassNames}
      modifiers={{ sunday: isSunday }}
      modifiersClassNames={{ sunday: "!text-danger" }}
      components={{
        MonthCaption: MonthCaptionComponent,
        Nav: EmptyNav,
      }}
      {...props}
    />
  )
})
Calendar.displayName = "Calendar"

export { Calendar }
