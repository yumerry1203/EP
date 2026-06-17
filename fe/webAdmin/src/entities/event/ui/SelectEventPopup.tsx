import type { EventListItem } from '@repo/api/event'
import { useCodeList } from '@repo/common-code'
import { type KeyboardEvent, useCallback, useEffect, useId, useMemo, useState } from 'react'

import { SELECT_EVENT_POPUP_KEYWORD_OPTIONS } from '@/entities/event/eventKeywordCategories'
import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import {
  type EventProgressStatusCheckboxLimit,
  useEventStatusCheckbox,
} from '@/entities/event/useEventStatusCheckbox'
import { SelectBox } from '@/shared/components/combobox'
import {
  DataGrid,
  type DataGridPageChangeEvent,
  type DataGridRowClickEvent,
} from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { DatePicker } from '@/shared/components/date-picker'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'

import { SELECT_EVENT_POPUP_PAGE_SIZE } from '../selectEventPopupSearch'
import { getSelectEventColumns } from './SelectEventColumns'

export interface SelectEventPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  checkedStatus: EventStatusFilterKey[]
  onStatusChange: (key: EventStatusFilterKey, checked: boolean) => void
  onReset: () => void
  /** 검색 버튼 — 키워드·진행상태·날짜로 목록 API 재조회 (부모에서 처리) */
  onSearchRequest?: (keyword: string, keywordSelect: string, checkedStatus: EventStatusFilterKey[], startDate?: Date, endDate?: Date) => void
  eventList: EventListItem[]
  /** `getEventList` 응답 totalCount — 미전달 시 그리드 클라이언트 슬라이스만 */
  eventTotalCount?: number
  gridSkip?: number
  onGridPageChange?: (event: DataGridPageChangeEvent) => void
  /** 행 클릭 시 선택 콜백 (선택된 행사 데이터 전달 후 팝업 닫힘) */
  onSelectEvent?: (event: EventListItem) => void
  /**
   * 진행상태 필터 체크박스 범위.
   * `partial`: 준비·진행만 (구성원 초대 등 완료·취소 행사 제외 UX)
   */
  progressStatusCheckboxLimit?: EventProgressStatusCheckboxLimit
}

export const SelectEventPopup = ({
  open,
  onOpenChange,
  checkedStatus,
  onStatusChange,
  onReset,
  onSearchRequest,
  eventList,
  eventTotalCount,
  gridSkip,
  onGridPageChange,
  onSelectEvent,
  progressStatusCheckboxLimit = 'all',
}: SelectEventPopupProps) => {
  const { list: eventProgressStatusList } = useCodeList('EVENT_PROGRESS_STATUS')
  const progressLabelMap = useMemo(
    () => Object.fromEntries(eventProgressStatusList.map((o) => [o.value, o.label])),
    [eventProgressStatusList]
  )
  const columns = useMemo(() => getSelectEventColumns(progressLabelMap), [progressLabelMap])

  const statusFilterIdPrefix = useId()
  const datePeriodIdPrefix = useId()
  const { options: eventStatusOptions } = useEventStatusCheckbox(progressStatusCheckboxLimit)

  const [keyword, setKeyword] = useState('')
  const [keywordSelect, setKeywordSelect] = useState<string>(SELECT_EVENT_POPUP_KEYWORD_OPTIONS[0].value)
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)

  useEffect(() => {
    if (!open) return
    setKeyword('')
    setKeywordSelect(SELECT_EVENT_POPUP_KEYWORD_OPTIONS[0].value)
    setStartDate(undefined)
    setEndDate(undefined)
  }, [open])

  const serverPagingEnabled =
    onGridPageChange != null && gridSkip != null && eventTotalCount != null

  const resultHeaderCount = serverPagingEnabled ? (eventTotalCount ?? eventList.length) : eventList.length

  const handleSearch = useCallback(() => {
    onSearchRequest?.(keyword, keywordSelect, checkedStatus, startDate, endDate)
  }, [keyword, keywordSelect, checkedStatus, startDate, endDate, onSearchRequest])

  const handleReset = useCallback(() => {
    setKeyword('')
    setKeywordSelect(SELECT_EVENT_POPUP_KEYWORD_OPTIONS[0].value)
    setStartDate(undefined)
    setEndDate(undefined)
    onReset()
  }, [onReset])

  const handleRowClick = useCallback(
    (e: DataGridRowClickEvent<EventListItem>) => {
      onSelectEvent?.(e.dataItem)
      onOpenChange(false)
    },
    [onSelectEvent, onOpenChange]
  )

  const handleKeywordEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    handleSearch()
  }

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="행사 선택"
      size="md"
      hideCancel
      hideConfirm
    >
      <div className="mb-7">
        <div className="border border-input rounded-xl px-8 py-6 flex flex-col gap-6">
          <div className="flex items-center">
            <div className="text-body-1 w-[120px]">키워드</div>
            <div className="flex items-center gap-2 flex-1">
              <SelectBox
                items={SELECT_EVENT_POPUP_KEYWORD_OPTIONS}
                value={keywordSelect}
                onChange={setKeywordSelect}
                size="sm"
                width="w-[140px]"
              />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="회사명, 행사번호, 행사명 검색"
                size="sm"
                wrapperClassName="w-full"
                endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                onKeyDown={handleKeywordEnter}
              />
            </div>
          </div>
          <div className="flex items-center">
            <div className="text-body-1 w-[120px]">진행상태</div>
            <div className="flex items-center gap-6">
              {eventStatusOptions.map((status) => {
                const isChecked = checkedStatus.includes(status.key)
                const checkboxId = `${statusFilterIdPrefix}-${status.key}`
                return (
                  <div key={status.key} className="flex items-center gap-2.5">
                    <Checkbox
                      id={checkboxId}
                      checked={isChecked}
                      onCheckedChange={(checked) => onStatusChange(status.key, !!checked)}
                    />
                    <label htmlFor={checkboxId} className="text-body-2 cursor-pointer select-none">
                      {status.label}
                    </label>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="flex items-center">
            <div className="text-body-1 w-[120px]">행사 기간</div>
            <div className="flex items-center gap-2 flex-1">
              <DatePicker
                id={`${datePeriodIdPrefix}-start`}
                value={startDate}
                onChange={setStartDate}
                placeholder="YYYY.MM.DD"
                size="sm"
                className="flex-1"
              />
              <span className="text-body-2 text-gray-2 shrink-0">~</span>
              <DatePicker
                id={`${datePeriodIdPrefix}-end`}
                value={endDate}
                onChange={setEndDate}
                placeholder="YYYY.MM.DD"
                size="sm"
                className="flex-1"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <Button
              type="button"
              variant="muted"
              size="default"
              onClick={handleReset}
              aria-label="검색 조건 초기화"
            >
              <img src="/images/icons/icon_reset.svg" alt="" className="mr-1" />
              초기화
            </Button>
            <Button type="button" variant="secondary" size="default" className="w-[94px]" onClick={handleSearch}>
              검색
            </Button>
          </div>
        </div>

        <div className="text-body-4 mt-8 mb-3">
          조회 결과<span className="text-body-3 text-primary ml-2">{resultHeaderCount}</span>건
        </div>
        <DataGrid<EventListItem>
          data={eventList}
          columns={columns}
          pageSize={SELECT_EVENT_POPUP_PAGE_SIZE}
          totalCount={serverPagingEnabled ? eventTotalCount : undefined}
          skip={serverPagingEnabled ? gridSkip : undefined}
          onPageChange={serverPagingEnabled ? onGridPageChange : undefined}
          dataItemKey="eventCode"
          onRowClick={handleRowClick}
          borderless
        >
          <DataGridEmpty type="inquiry" />
        </DataGrid>
      </div>
    </Popup>
  )
}

SelectEventPopup.displayName = 'SelectEventPopup'
