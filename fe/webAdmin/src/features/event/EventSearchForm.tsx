import { zodResolver } from '@hookform/resolvers/zod'
import { isBefore, max, startOfDay } from 'date-fns'
import { type KeyboardEvent, useEffect, useMemo, useState } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { SelectBox } from '@/shared/components/combobox'
import { DatePicker } from '@/shared/components/date-picker'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

/** 상태 옵션 타입 (파일 내부 전용 — 외부 미사용, Fast Refresh 위해 비export) */
interface StatusOption<T extends string> {
  key: T
  label: string
}

/** 키워드 검색 유형 옵션 (파일 내부 전용) */
interface KeywordOption {
  value: string
  label: string
}

/** props 타입 */
interface EventSearchFormProps<T extends string> {
  keywordPlaceholder: string
  periodLabel: string
  statusLabel: string
  statusOptions: readonly StatusOption<T>[]
  /**
   * 키워드 유형 선택 옵션. 제공 시 SelectBox + Input 조합으로 표시.
   * 미제공 시 기존 단순 Input 유지.
   */
  keywordOptions?: readonly KeywordOption[]
  /** 첫 렌더 기간 필드 기본값 */
  defaultPeriod?: { startDate: Date; endDate: Date }
  /**
   * 초기화 시 기간값. 없으면 `defaultPeriod` 복구, 그것도 없으면 빈 값.
   * 전체 행사 조회는 `dateUtils.getLocalCalendarYearRange()` 등으로 초기 진입 연도와 초기화 연도를 맞춘다.
   */
  resetPeriod?: () => { startDate?: Date; endDate?: Date }
  /**
   * 외부에서 기간 필드를 동적으로 동기화.
   * - `undefined` (기본): 동기화 없음 (기존 폼 값 유지)
   * - `null`: 기간 필드 초기화 (행사 미선택 시)
   * - `{ startDate?, endDate? }`: 해당 날짜로 필드 갱신 (행사 선택 시 자동 설정)
   */
  syncedPeriod?: { startDate?: Date; endDate?: Date } | null
  /**
   * true(기본): 시작일 선택 최소값이 오늘(포함) — 과거 행사 기간 검색 불가.
   * false: `minDate`/`maxDate` 없음(기획상 초기 검색폭 제한 미적용). 종료일은 시작일보다 빠르지 않게만 정리.
   */
  restrictPeriodPickersToTodayOrFuture?: boolean
  onSearch?: (payload: {
    /** keywordOptions 미제공 시 빈 문자열 */
    keywordSelect: string
    keyword: string
    startDate?: Date
    endDate?: Date
    checkedStatus: T[]
  }) => void
  onReset?: () => void
}

const eventSearchSchema = z.object({
  keywordSelect: z.string(),
  keyword: z.string(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
})

type EventSearchFormValues = z.infer<typeof eventSearchSchema>

export const EventSearchForm = <T extends string>({
  keywordPlaceholder,
  periodLabel,
  statusLabel,
  statusOptions,
  keywordOptions,
  defaultPeriod,
  resetPeriod,
  syncedPeriod,
  restrictPeriodPickersToTodayOrFuture = true,
  onSearch,
  onReset,
}: EventSearchFormProps<T>) => {
  const form = useForm<EventSearchFormValues>({
    resolver: zodResolver(eventSearchSchema),
    defaultValues: {
      keywordSelect: keywordOptions?.[0]?.value ?? '',
      keyword: '',
      startDate: defaultPeriod?.startDate,
      endDate: defaultPeriod?.endDate,
    },
  })

  const { setValue } = form

  /** syncedPeriod 변경 시 날짜 필드 동기화 (undefined = 동기화 없음, null = 초기화, object = 설정) */
  useEffect(() => {
    if (syncedPeriod === undefined) return
    if (syncedPeriod === null) {
      setValue('startDate', undefined)
      setValue('endDate', undefined)
    } else {
      setValue('startDate', syncedPeriod.startDate)
      setValue('endDate', syncedPeriod.endDate)
    }
  }, [syncedPeriod, setValue])

  /** 오늘(포함) 이후만 선택 — DatePicker `minDate`와 동일 기준 */
  const minSelectableDate = useMemo(() => startOfDay(new Date()), [])

  const watchedStartDate = useWatch({ control: form.control, name: 'startDate' })
  /** 종료일 하한: `restrictPeriodPickersToTodayOrFuture`일 때 오늘·시작일 중 늦은 날, 아니면 시작일만 */
  const endDatePickerMin = useMemo(() => {
    if (!restrictPeriodPickersToTodayOrFuture) {
      return watchedStartDate ? startOfDay(watchedStartDate) : undefined
    }
    return watchedStartDate
      ? max([minSelectableDate, startOfDay(watchedStartDate)])
      : minSelectableDate
  }, [minSelectableDate, restrictPeriodPickersToTodayOrFuture, watchedStartDate])

  useEffect(() => {
    const end = form.getValues('endDate')
    if (end == null || endDatePickerMin == null) return
    if (isBefore(end, endDatePickerMin)) {
      form.setValue('endDate', undefined)
    }
  }, [endDatePickerMin, form])

  /** 상태 체크 관리 */
  const [checkedStatus, setCheckedStatus] = useState<T[]>([])

  /** 전체 key 찾기 (첫번째가 전체라고 가정) */
  const allKey = statusOptions[0]?.key

  /** 체크박스 변경 */
  const handleChange = (key: T, checked: boolean) => {
    let next: T[] = []

    if (key === allKey) {
      next = checked ? statusOptions.map((s) => s.key) : []
    } else {
      if (checked) {
        next = [...checkedStatus.filter((v) => v !== allKey), key]
      } else {
        next = checkedStatus.filter((v) => v !== key && v !== allKey)
      }

      const allSelected = statusOptions
        .filter((s) => s.key !== allKey)
        .every((s) => next.includes(s.key))

      if (allSelected) {
        next = statusOptions.map((s) => s.key)
      }
    }

    setCheckedStatus(next)
  }


  const handleSearch = () => {
    const values = form.getValues()
    onSearch?.({
      keywordSelect: values.keywordSelect,
      keyword: values.keyword,
      startDate: values.startDate,
      endDate: values.endDate,
      checkedStatus: checkedStatus,
    })
  }

  const handleKeywordEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    handleSearch()
  }

  const handleReset = () => {
    const nextPeriod = resetPeriod?.() ?? defaultPeriod
    form.reset({
      keywordSelect: keywordOptions?.[0]?.value ?? '',
      keyword: '',
      startDate: nextPeriod?.startDate,
      endDate: nextPeriod?.endDate,
    })
    setCheckedStatus([])
    onReset?.()
  }

  return (
    <div className="border border-input rounded-xl px-10 py-8 mt-6">
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            handleSearch()
          }}
        >
          <div className="flex gap-[60px]">
            {/* 키워드 */}
            <div className="flex gap-6 items-center">
              <div className="text-body-1 min-w-20">키워드</div>
              <div className="flex gap-2">
                {keywordOptions && keywordOptions.length > 0 && (
                  <Controller
                    name="keywordSelect"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <SelectBox
                          items={keywordOptions as { value: string; label: string }[]}
                          value={field.value}
                          onChange={field.onChange}
                          size="sm"
                        />
                      </Field>
                    )}
                  />
                )}
                <Controller
                  name="keyword"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <Input
                        {...field}
                        placeholder={keywordPlaceholder}
                        size="sm"
                        endIcon={<img src="/images/icons/icon_search_black.svg" alt="search"/>}
                        className="w-[320px]"
                        wrapperClassName="w-[320px]"
                        onKeyDown={handleKeywordEnter}
                      />
                    </Field>
                  )}
                />
              </div>
            </div>

            {/* 기간 */}
            <div className="flex gap-6 items-center text-body-1">
              <div className="w-20">{periodLabel}</div>
              <div className="flex gap-4 items-center">
                <Controller
                  name="startDate"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <DatePicker
                        {...field}
                        size="sm"
                        className="w-[200px]"
                        {...(restrictPeriodPickersToTodayOrFuture
                          ? { minDate: minSelectableDate }
                          : {})}
                      />
                    </Field>
                  )}
                />
                <span>~</span>
                <Controller
                  name="endDate"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <DatePicker
                        {...field}
                        size="sm"
                        className="w-[200px]"
                        {...(endDatePickerMin ? { minDate: endDatePickerMin } : {})}
                      />
                    </Field>
                  )}
                />
              </div>
            </div>
          </div>

          {/* 상태 */}
          <div className="flex items-center justify-between text-body-1 mt-5">
            <div className="flex items-center gap-6">
              <div className="min-w-20">{statusLabel}</div>
              <div className="flex items-center gap-6">
                {statusOptions.map((status) => {
                  const isChecked = checkedStatus.includes(status.key)

                  return (
                    <div key={status.key} className="flex items-center gap-2">
                      <Checkbox
                        id={status.key}
                        checked={isChecked}
                        onCheckedChange={(checked) =>
                          handleChange(status.key, !!checked)
                        }
                      />
                      <label
                        htmlFor={status.key}
                        className="text-body-2 cursor-pointer select-none"
                      >
                        {status.label}
                      </label>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="muted" onClick={handleReset}>
                <img src="/images/icons/icon_reset.svg" alt="" className="w-4 h-4 mr-1" />
                초기화
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-[94px]"
                onClick={handleSearch}
              >
                검색
              </Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}

EventSearchForm.displayName = "EventSearchForm"
