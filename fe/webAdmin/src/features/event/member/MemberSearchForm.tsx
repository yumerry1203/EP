import { zodResolver } from '@hookform/resolvers/zod'
import { useCodeList } from '@repo/common-code'
import { useCallback, useEffect, useMemo } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'

import { useGetEventUniformSetting } from '@/entities/event/member/useGetEventUniformSetting'
import { useEventSelectionStore } from '@/entities/event/store'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import {
  buildMemberListSearchFilters,
  MEMBER_SEARCH_AUTH_ALL,
  type MemberListSearchFilters,
  type MemberSearchStatusKey,
  PARTICIPATION_STATUS_FILTER_CODES,
} from '@/features/event/member/memberListSearch'
import { toggleAllExclusiveByDelta } from '@/features/event/member/memberToggle.utils'
import { createMemberSearchFormDefaultValues } from '@/features/event/member/search/memberSearch.constants'
import { type MemberSearchFormValues,memberSearchSchema } from '@/features/event/member/search/memberSearchSchema'
import { useMemberSearchChecks } from '@/features/event/member/search/useMemberSearchChecks'
import { SelectBox } from '@/shared/components/combobox'
import { MultiSelectBox } from '@/shared/components/multi-select-combobox'
import { type TreeDataItem } from '@/shared/components/tree-list'
import { TreeMultiSelect } from '@/shared/components/tree-multi-select'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

const KEYWORD_SEARCH_OPTIONS = [
  { value: '1', label: '참가자명(별명)' },
  { value: '2', label: '구성원 코드' },
  { value: '3', label: '휴대전화번호' },
  { value: '4', label: '이메일 주소' },
] as const

type MemberSearchFormProps = {
  onApplySearch: (filters: MemberListSearchFilters) => void
  /** 조직 트리 — 라우트/페이지에서 `useOrgnzTree` 등으로 주입 (event→company cross-import 방지) */
  orgnzTreeData: TreeDataItem[]
}

export const MemberSearchForm = ({ onApplySearch, orgnzTreeData }: MemberSearchFormProps) => {
  const defaultValues = useMemo(() => createMemberSearchFormDefaultValues(), [])
  const form = useForm<MemberSearchFormValues>({
    resolver: zodResolver(memberSearchSchema),
    defaultValues,
  })
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { data: selectedEventItem } = useGetEventDetail(selectedEventCode)
  const showUniform = selectedEventItem?.uniformCollectYn === 'Y'
  const { data: uniformSettings } = useGetEventUniformSetting(
    showUniform ? selectedEventCode : null,
  )
  const { list: officePositionItems } = useCodeList('OFFICE_POSITION')
  const { list: officeDutyItems } = useCodeList('OFFICE_DUTY')
  const { list: eventRoleItems } = useCodeList('EVENT_ROLE', true)
  const { list: participationStatusItems } = useCodeList('PARTICIPATION_STATUS', true)

  const eventRoleCodeIds = useMemo(() => eventRoleItems.map((o) => o.value), [eventRoleItems])
  const {
    checkedStatus,
    checkedAuth,
    handleStatusChange,
    handleAuthChange,
    reset: resetChecks,
  } = useMemberSearchChecks(eventRoleCodeIds)
  const authCheckOptions = useMemo(
    () => [
      { value: MEMBER_SEARCH_AUTH_ALL, label: '전체' },
      ...eventRoleItems.map((o) => ({ value: o.value, label: o.label })),
    ],
    [eventRoleItems],
  )
  const statusCheckOptions = useMemo(
    () => [
      { key: 'all' as MemberSearchStatusKey, label: '전체' },
      // PARTICIPATION_STATUS_FILTER_CODES(W/P/NP): 검색 필터로 노출할 상태 고정.
      // useCodeList 의 excludeDisplayN 과 별개로, 서버 displayYn 운영 정책이 바뀌어
      // L(이탈) 등이 displayYn:'Y' 가 되더라도 검색 체크박스에는 항상 제외되도록 방어한다.
      ...participationStatusItems
        .filter((item) =>
          (PARTICIPATION_STATUS_FILTER_CODES as readonly string[]).includes(item.value),
        )
        .map((item) => ({ key: item.value as MemberSearchStatusKey, label: item.label })),
    ],
    [participationStatusItems],
  )

  const uniformOptions = useMemo(() => {
    const optionMap = new Map<string, string>()
    ;(uniformSettings?.optionList ?? []).forEach((option) => {
      optionMap.set(String(option.uniformOptionNo), option.optionName)
    })
    return [{ value: 'all', label: '전체' }, ...Array.from(optionMap.entries()).map(([value, label]) => ({ value, label }))]
  }, [uniformSettings?.optionList])

  useEffect(() => {
    const selectedUniforms = form.getValues('multiSelect3')
    const validValueSet = new Set(uniformOptions.map((item) => item.value))
    const nextSelectedUniforms = selectedUniforms.filter((value) => validValueSet.has(value))
    if (nextSelectedUniforms.length === selectedUniforms.length) return
    form.setValue('multiSelect3', nextSelectedUniforms)
  }, [form, uniformOptions])

  const officePositionOptions = useMemo(
    () => [{ value: 'all', label: '전체' }, ...officePositionItems.map((item) => ({ value: item.value, label: item.label }))],
    [officePositionItems]
  )

  const officeDutyOptions = useMemo(
    () => [{ value: 'all', label: '전체' }, ...officeDutyItems.map((item) => ({ value: item.value, label: item.label }))],
    [officeDutyItems]
  )

  const officePositionValues = useMemo(() => officePositionItems.map((o) => o.value), [officePositionItems])
  const officeDutyValues = useMemo(() => officeDutyItems.map((o) => o.value), [officeDutyItems])
  const uniformNonAllValues = useMemo(
    () => uniformOptions.filter((o) => o.value !== 'all').map((o) => o.value),
    [uniformOptions],
  )

  useEffect(() => {
    form.reset(createMemberSearchFormDefaultValues())
    resetChecks()
  }, [selectedEventCode, form, resetChecks])

  const handleOfficePositionChange = useCallback(
    (next: string[]) => {
      form.setValue(
        'multiSelect1',
        toggleAllExclusiveByDelta(form.getValues('multiSelect1'), next, officePositionValues),
      )
    },
    [form, officePositionValues],
  )

  const handleOfficeDutyChange = useCallback(
    (next: string[]) => {
      form.setValue(
        'multiSelect2',
        toggleAllExclusiveByDelta(form.getValues('multiSelect2'), next, officeDutyValues),
      )
    },
    [form, officeDutyValues],
  )

  const handleUniformChange = useCallback(
    (next: string[]) => {
      form.setValue(
        'multiSelect3',
        toggleAllExclusiveByDelta(form.getValues('multiSelect3'), next, uniformNonAllValues),
      )
    },
    [form, uniformNonAllValues],
  )

  const handleSearch = () => {
    if (!selectedEventCode) return
    const values = form.getValues()
    onApplySearch(
      buildMemberListSearchFilters(
        {
          keywordSelect: values.keywordSelect,
          keyword: values.keyword,
          orgnz: values.orgnz,
          multiSelect1: values.multiSelect1,
          multiSelect2: values.multiSelect2,
          multiSelect3: values.multiSelect3,
        },
        checkedStatus,
        checkedAuth,
        eventRoleCodeIds
      )
    )
  }

  const handleReset = () => {
    form.reset(createMemberSearchFormDefaultValues())
    resetChecks()
    onApplySearch({})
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
          <div className="flex flex-col gap-8">
            {/* 키워드 검색 */}
            <div className="flex gap-6 items-center">
              <div className="text-body-1 min-w-20">키워드</div>
              <div className="flex gap-2">
                <Controller
                  name="keywordSelect"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <SelectBox
                        items={KEYWORD_SEARCH_OPTIONS}
                        value={field.value}
                        onChange={field.onChange}
                        size="sm"
                      />
                    </Field>
                  )}
                />
                <Controller
                  name="keyword"
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <Input
                        {...field}
                        id="keyword"
                        type="text"
                        placeholder="검색어를 입력해 주세요."
                        size="sm"
                        endIcon={<img src="/images/icons/icon_search_black.svg" alt="search"/>}
                        wrapperClassName="w-[730px]"
                        className="w-[730px]"
                      />
                    </Field>
                  )}
                />
              </div>
            </div>
            <div className="flex gap-[60px] h-10">
              <div className="flex items-center gap-6">
                <div className="text-body-1 min-w-20">참가 상태</div>
                <div className="flex items-center gap-6">
                  {statusCheckOptions.map((status) => {
                    const isChecked = checkedStatus.includes(status.key)
                    return (
                      <div key={status.key} className="flex items-center gap-2">
                        <Checkbox
                          id={status.key}
                          checked={isChecked}
                          onCheckedChange={(checked) =>
                            handleStatusChange(status.key, !!checked)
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
              <div className="flex items-center gap-6">
                <div className="text-body-1 min-w-20">행사 권한</div>
                <div className="flex items-center gap-6">
                  {authCheckOptions.map((opt) => {
                    const isChecked = checkedAuth.includes(opt.value)
                    return (
                      <div key={opt.value} className="flex items-center gap-2">
                        <Checkbox
                          id={`auth-${opt.value}`}
                          checked={isChecked}
                          onCheckedChange={(c) => handleAuthChange(opt.value, !!c)}
                        />
                        <label
                          htmlFor={`auth-${opt.value}`}
                          className="text-body-2 cursor-pointer select-none"
                        >
                          {opt.label}
                        </label>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-between">
              <div className="flex gap-[60px]">
                <div className="flex gap-6 items-center">
                  <div className="text-body-1 min-w-20">조직</div>
                  <Controller
                    name="orgnz"
                    control={form.control}
                    render={({ field }) => (
                      <Field className="w-auto">
                        <TreeMultiSelect
                          data={orgnzTreeData}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="조직 전체"
                          width="min-w-[134px] w-max max-w-[416px]"
                          contentHeight="max-h-[336px]"
                        />
                      </Field>
                    )}
                  />
                </div>
                <div className="flex gap-6 items-center">
                  <div className="text-body-1 min-w-20">직급 / 직책</div>
                  <div className='flex gap-2'>
                    <Controller
                      name="multiSelect1"
                      control={form.control}
                      render={({ field }) => (
                        <Field>
                          <MultiSelectBox
                            items={officePositionOptions}
                            placeholder="직급 전체"
                            value={field.value}
                            onChange={handleOfficePositionChange}
                            width="w-[134px]"
                          />
                        </Field>
                      )}
                    />
                    <Controller
                      name="multiSelect2"
                      control={form.control}
                      render={({ field }) => (
                        <Field>
                          <MultiSelectBox
                            items={officeDutyOptions}
                            placeholder="직책 전체"
                            value={field.value}
                            onChange={handleOfficeDutyChange}
                            width="w-[134px]"
                          />
                        </Field>
                      )}
                    />
                  </div>
                </div>
                {showUniform && (
                  <div className="flex gap-6 items-center">
                    <div className="text-body-1 min-w-20">단체복</div>
                    <Controller
                      name="multiSelect3"
                      control={form.control}
                      render={({ field }) => (
                        <Field>
                          <MultiSelectBox
                            items={uniformOptions}
                            placeholder="단체복 전체"
                            value={field.value}
                            onChange={handleUniformChange}
                            width="w-[134px]"
                          />
                        </Field>
                      )}
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="muted"
                  size="default"
                  className="w-95 whitespace-nowrap"
                  onClick={handleReset}
                  aria-label="검색 조건 초기화"
                >
                  <img src="/images/icons/icon_reset.svg" alt="" className="mr-1" />
                  초기화
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  className="w-[94px]"
                  onClick={handleSearch}
                >
                  검색
                </Button>
              </div>
            </div> 
          </div>
        </form>
      </FormProvider>
    </div>
  )
}

MemberSearchForm.displayName = "MemberSearchForm"
