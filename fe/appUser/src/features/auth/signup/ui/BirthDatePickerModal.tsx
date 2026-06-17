import IconNavArrowDown from '@assets/images/common/icon_nav_arrow_down.svg'
import IconBack from '@assets/images/icons/icon_back.svg'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { parseYYYYMMDD } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

type PickerView = 'day' | 'year' | 'month'

const MIN_YEAR = 1900
const YEARS_PER_PAGE = 12
const MIN_YEAR_BASE = Math.floor(MIN_YEAR / YEARS_PER_PAGE) * YEARS_PER_PAGE

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const

const pad2 = (n: number) => String(n).padStart(2, '0')
const MONTH_LABELS = Array.from({ length: 12 }, (_, i) => `${pad2(i + 1)}월`)

const toStartOfDay = (date: Date) => {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

/** 선택 가능한 최대 날짜 = 어제 (오늘 이후 불가 — validation.ts isValidPastBirthDate 와 동일 규칙) */
const getMaxDate = () => {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return toStartOfDay(date)
}

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

/** year/month 의 1일 Date (day-of-month 정보는 버린다) */
const monthStart = (year: number, month: number) => new Date(year, month, 1)

const compareYearMonth = (yearA: number, monthA: number, yearB: number, monthB: number) =>
  yearA !== yearB ? yearA - yearB : monthA - monthB

const formatYmd = (d: Date) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`
const formatDot = (d: Date) => `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`

interface BirthDatePickerModalProps {
  open: boolean
  selectedBirthDate: string | null
  onOpenChange: (open: boolean) => void
  onSelect: (birthDate: string) => void
}

/** 연/월 선택 그리드 칩 (3열) — 연도·월 뷰 공용 */
interface GridChipProps {
  label: string
  selected: boolean
  disabled?: boolean
  accessibilityLabel: string
  onPress: () => void
}

const GridChip = ({ label, selected, disabled, accessibilityLabel, onPress }: GridChipProps) => (
  <View className="w-1/3 p-1">
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled: !!disabled }}
      className={cn(
        'h-14 items-center justify-center rounded-md border',
        selected ? 'border-primary bg-primary' : 'border-input bg-background',
        disabled && 'opacity-30',
      )}
    >
      <Text variant="m-7" className={selected ? 'text-white' : 'text-foreground'}>
        {label}
      </Text>
    </Pressable>
  </View>
)
GridChip.displayName = 'BirthDatePickerGridChip'

/** 연/월 뷰 상단 페이지 네비게이션 ( ‹  제목  › ) */
interface PagerHeaderProps {
  title: string
  prevLabel: string
  nextLabel: string
  canPrev: boolean
  canNext: boolean
  onPrev: () => void
  onNext: () => void
}

const PagerHeader = ({
  title,
  prevLabel,
  nextLabel,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: PagerHeaderProps) => (
  <View className="mb-6 flex-row items-center justify-between">
    <Pressable
      onPress={onPrev}
      disabled={!canPrev}
      accessibilityRole="button"
      accessibilityLabel={prevLabel}
      className={cn('h-11 w-11 items-start justify-center', !canPrev && 'opacity-30')}
    >
      <IconBack width={20} height={20} />
    </Pressable>
    <Text variant="title-6" className="flex-1 text-center text-foreground">
      {title}
    </Text>
    <Pressable
      onPress={onNext}
      disabled={!canNext}
      accessibilityRole="button"
      accessibilityLabel={nextLabel}
      className={cn('h-11 w-11 items-end justify-center', !canNext && 'opacity-30')}
    >
      <IconBack width={20} height={20} style={{ transform: [{ rotate: '180deg' }] }} />
    </Pressable>
  </View>
)
PagerHeader.displayName = 'BirthDatePickerPagerHeader'

/**
 * 생년월일 단일 선택 캘린더 바텀시트.
 * Figma `MO/Calender/Day`(node 14937:31782) BottomSheet 디자인을 이식 (day/year/month 3-view + pending→확인).
 * - 일 선택: 헤더 `‹ 연▾ 월▾ ›` + 일 그리드, 하단 `취소 | {날짜} 선택`(커밋)
 * - 연/월 선택: pending 후 `취소 | 확인`
 * - 단일 선택 / 미래(어제 이후) 비활성 / 연도 하한 1900 / 오늘 = green 테두리 링 마커
 */
export const BirthDatePickerModal = ({
  open,
  selectedBirthDate,
  onOpenChange,
  onSelect,
}: BirthDatePickerModalProps) => {
  const insets = useSafeAreaInsets()
  const maxDate = useMemo(() => getMaxDate(), [])
  const maxYear = maxDate.getFullYear()
  const maxMonth = maxDate.getMonth()
  const today = useMemo(() => toStartOfDay(new Date()), [])

  const committedDate = useMemo(() => {
    const parsed = parseYYYYMMDD(selectedBirthDate ?? '')
    return parsed && parsed <= maxDate ? parsed : null
  }, [maxDate, selectedBirthDate])

  const [view, setView] = useState<PickerView>('day')
  const [viewMonth, setViewMonth] = useState<Date>(committedDate ?? maxDate)
  const [selectedDate, setSelectedDate] = useState<Date | null>(committedDate)
  const [pendingYear, setPendingYear] = useState<number>((committedDate ?? maxDate).getFullYear())
  const [pendingMonth, setPendingMonth] = useState<number>((committedDate ?? maxDate).getMonth())
  const [yearBase, setYearBase] = useState<number>(
    Math.floor((committedDate ?? maxDate).getFullYear() / YEARS_PER_PAGE) * YEARS_PER_PAGE,
  )

  // 열릴 때마다 현재 저장값(committedDate) 기준으로 초기화
  useEffect(() => {
    if (!open) return
    const base = committedDate ?? maxDate
    setView('day')
    setViewMonth(base)
    setSelectedDate(committedDate)
    setPendingYear(base.getFullYear())
    setPendingMonth(base.getMonth())
    setYearBase(Math.floor(base.getFullYear() / YEARS_PER_PAGE) * YEARS_PER_PAGE)
  }, [committedDate, maxDate, open])

  const year = viewMonth.getFullYear()
  const month = viewMonth.getMonth()

  const close = () => onOpenChange(false)

  // ---- 일 뷰 ----
  const canPrevMonth = compareYearMonth(year, month, MIN_YEAR, 0) > 0
  const canNextMonth = compareYearMonth(year, month, maxYear, maxMonth) < 0

  const goPrevMonth = () => {
    if (canPrevMonth) setViewMonth(monthStart(year, month - 1))
  }
  const goNextMonth = () => {
    if (canNextMonth) setViewMonth(monthStart(year, month + 1))
  }

  const openYearView = () => {
    setPendingYear(year)
    setYearBase(Math.floor(year / YEARS_PER_PAGE) * YEARS_PER_PAGE)
    setView('year')
  }
  const openMonthView = () => {
    setPendingMonth(month)
    setView('month')
  }

  const handleSelectDay = (day: number) => {
    const next = new Date(year, month, day)
    if (next > maxDate) return
    setSelectedDate(next)
  }

  const commitDay = () => {
    if (!selectedDate) return
    onSelect(formatYmd(selectedDate))
    onOpenChange(false)
  }

  const weeks = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay()
    const lastDate = new Date(year, month + 1, 0).getDate()
    const cells: (number | null)[] = [
      ...Array.from<unknown, null>({ length: firstWeekday }, () => null),
      ...Array.from({ length: lastDate }, (_, i) => i + 1),
    ]
    while (cells.length % 7 !== 0) cells.push(null)
    const rows: (number | null)[][] = []
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
    return rows
  }, [year, month])

  // ---- 연도 뷰 ----
  const yearItems = Array.from({ length: YEARS_PER_PAGE }, (_, i) => yearBase + i)
  const canYearPrev = yearBase > MIN_YEAR_BASE
  const canYearNext = yearBase + YEARS_PER_PAGE <= maxYear

  const applyYear = () => {
    const nextMonth = pendingYear === maxYear && month > maxMonth ? maxMonth : month
    setViewMonth(monthStart(pendingYear, nextMonth))
    setView('day')
  }

  // ---- 월 뷰 ----
  const canMonthYearPrev = year > MIN_YEAR
  const canMonthYearNext = year < maxYear

  const monthYearPrev = () => {
    if (canMonthYearPrev) setViewMonth(monthStart(year - 1, month))
  }
  const monthYearNext = () => {
    if (canMonthYearNext) setViewMonth(monthStart(year + 1, month))
  }

  const applyMonth = () => {
    const nextMonth = year === maxYear && pendingMonth > maxMonth ? maxMonth : pendingMonth
    setViewMonth(monthStart(year, nextMonth))
    setView('day')
  }

  // ---- footer ----
  const footer =
    view === 'day'
      ? {
          onCancel: close,
          onConfirm: commitDay,
          confirmDisabled: !selectedDate,
          confirmLabel: selectedDate ? `${formatDot(selectedDate)} 선택` : '선택',
        }
      : view === 'year'
        ? {
            onCancel: () => setView('day'),
            onConfirm: applyYear,
            confirmDisabled: false,
            confirmLabel: '확인',
          }
        : {
            onCancel: () => setView('day'),
            onConfirm: applyMonth,
            confirmDisabled: false,
            confirmLabel: '확인',
          }

  return (
    <AppBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="날짜 선택"
      dynamicSizing
      hideConfirm
      hideHandle
    >
      <View className="gap-6 px-6" style={{ paddingBottom: Math.max(insets.bottom, 24) }}>
        {view === 'day' && (
          <View>
            {/* 헤더: ‹ 연▾ 월▾ › */}
            <View className="mb-6 flex-row items-center justify-between">
              <Pressable
                onPress={goPrevMonth}
                disabled={!canPrevMonth}
                accessibilityRole="button"
                accessibilityLabel="이전 달"
                className={cn('h-11 w-11 items-start justify-center', !canPrevMonth && 'opacity-30')}
              >
                <IconBack width={20} height={20} />
              </Pressable>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={openYearView}
                  accessibilityRole="button"
                  accessibilityLabel="연도 선택"
                  className="flex-row items-center gap-1 px-1 py-0.5"
                >
                  <Text variant="title-6" className="text-foreground">
                    {year}년
                  </Text>
                  <IconNavArrowDown width={20} height={20} />
                </Pressable>
                <Pressable
                  onPress={openMonthView}
                  accessibilityRole="button"
                  accessibilityLabel="월 선택"
                  className="flex-row items-center gap-1 px-1 py-0.5"
                >
                  <Text variant="title-6" className="text-foreground">
                    {month + 1}월
                  </Text>
                  <IconNavArrowDown width={20} height={20} />
                </Pressable>
              </View>

              <Pressable
                onPress={goNextMonth}
                disabled={!canNextMonth}
                accessibilityRole="button"
                accessibilityLabel="다음 달"
                className={cn('h-11 w-11 items-end justify-center', !canNextMonth && 'opacity-30')}
              >
                <IconBack width={20} height={20} style={{ transform: [{ rotate: '180deg' }] }} />
              </Pressable>
            </View>

            {/* 요일 헤더 */}
            <View className="mb-2 flex-row border-b border-input pb-3">
              {WEEKDAY_LABELS.map((label, index) => (
                <View key={label} className="flex-1 items-center">
                  <Text variant="m-10" className={index === 0 ? 'text-danger' : 'text-foreground'}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>

            {/* 일 그리드 */}
            {weeks.map((week, weekIndex) => (
              <View key={`week-${weekIndex}`} className="flex-row">
                {week.map((day, dayIndex) => {
                  if (day == null) {
                    return <View key={`blank-${dayIndex}`} className="h-11 flex-1" />
                  }
                  const date = new Date(year, month, day)
                  const disabled = date > maxDate
                  const selected = selectedDate != null && isSameDay(date, selectedDate)
                  const isTodayCell = isSameDay(date, today)
                  const isSunday = dayIndex === 0
                  return (
                    <View key={`day-${day}`} className="h-11 flex-1 items-center justify-center">
                      <Pressable
                        onPress={() => handleSelectDay(day)}
                        disabled={disabled}
                        accessibilityRole="button"
                        accessibilityLabel={`${year}년 ${month + 1}월 ${day}일`}
                        accessibilityState={{ selected, disabled }}
                        className={cn(
                          'h-11 w-11 items-center justify-center rounded-full',
                          selected && 'bg-primary',
                          !selected && isTodayCell && 'border border-primary',
                        )}
                      >
                        <Text
                          variant={selected ? 'm-9' : 'm-10'}
                          className={cn(
                            disabled
                              ? 'text-gray-1'
                              : selected
                                ? 'text-white'
                                : isSunday
                                  ? 'text-danger'
                                  : 'text-foreground',
                          )}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    </View>
                  )
                })}
              </View>
            ))}
          </View>
        )}

        {view === 'year' && (
          <View>
            <PagerHeader
              title="연도 선택"
              prevLabel="이전 연도"
              nextLabel="다음 연도"
              canPrev={canYearPrev}
              canNext={canYearNext}
              onPrev={() => setYearBase((base) => base - YEARS_PER_PAGE)}
              onNext={() => setYearBase((base) => base + YEARS_PER_PAGE)}
            />
            <View className="flex-row flex-wrap">
              {yearItems.map((item) => (
                <GridChip
                  key={item}
                  label={`${item}년`}
                  selected={item === pendingYear}
                  disabled={item < MIN_YEAR || item > maxYear}
                  accessibilityLabel={`${item}년`}
                  onPress={() => setPendingYear(item)}
                />
              ))}
            </View>
          </View>
        )}

        {view === 'month' && (
          <View>
            <PagerHeader
              title={`${year}년`}
              prevLabel="이전 해"
              nextLabel="다음 해"
              canPrev={canMonthYearPrev}
              canNext={canMonthYearNext}
              onPrev={monthYearPrev}
              onNext={monthYearNext}
            />
            <View className="flex-row flex-wrap">
              {MONTH_LABELS.map((label, index) => (
                <GridChip
                  key={label}
                  label={label}
                  selected={index === pendingMonth}
                  disabled={year === maxYear && index > maxMonth}
                  accessibilityLabel={`${index + 1}월`}
                  onPress={() => setPendingMonth(index)}
                />
              ))}
            </View>
          </View>
        )}

        {/* 하단 버튼 — 취소 | (확인 / {날짜} 선택) */}
        <View className="flex-row gap-2">
          <Button
            variant="common"
            size="lg"
            className="px-5"
            onPress={footer.onCancel}
            accessibilityLabel="취소"
          >
            취소
          </Button>
          <Button
            variant="default"
            size="lg"
            className="flex-1"
            disabled={footer.confirmDisabled}
            onPress={footer.onConfirm}
            accessibilityLabel={footer.confirmLabel}
          >
            {footer.confirmLabel}
          </Button>
        </View>
      </View>
    </AppBottomSheet>
  )
}

BirthDatePickerModal.displayName = 'BirthDatePickerModal'
