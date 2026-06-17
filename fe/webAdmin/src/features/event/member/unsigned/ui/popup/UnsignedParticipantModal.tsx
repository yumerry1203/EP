import type { EventUnsignedParticipantListDtoV1 } from '@repo/api/event-participant'
import { useMemo } from 'react'

import { PLACEHOLDER_MAP, SEARCH_FIELD_OPTIONS } from '@/features/event/member/unsigned/constants'
import { useUnsignedParticipantModal } from '@/features/event/member/unsigned/useUnsignedParticipantModal'
import { SelectBox } from '@/shared/components/combobox'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { MultiSelectBox } from '@/shared/components/multi-select-combobox'
import { TreeMultiSelect } from '@/shared/components/tree-multi-select'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Pagination } from '@/shared/ui/pagination'
import { Popup } from '@/shared/ui/popup'

import { buildUnsignedParticipantColumns } from './UnsignedParticipantColumns'

export interface UnsignedParticipantModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventCode: string | null
}

export const UnsignedParticipantModal = ({
  open,
  onOpenChange,
  eventCode,
}: UnsignedParticipantModalProps) => {
  const {
    list,
    totalCount,
    isFetching,
    participationLabelMap,
    participationStatusOptions,
    eventRoleCheckOptions,
    officePositionOptions,
    officeDutyOptions,
    orgnzTreeData,
    draft,
    setDraft,
    pageNum,
    setPageNum,
    pageSize,
    isDownloading,
    handleDownload,
    handleSearch,
    handleReset,
    handleKeyDown,
    handlePageSizeChange,
    handleParticipationStatusChange,
    handleEventRoleChange,
    handleOfficePositionChange,
    handleOfficeDutyChange,
  } = useUnsignedParticipantModal(eventCode, open)

  const columns = useMemo(
    () => buildUnsignedParticipantColumns(participationLabelMap),
    [participationLabelMap],
  )

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="미가입자 확인"
      size="lg"
      hideCancel
      confirmText="닫기"
      onConfirm={() => onOpenChange(false)}
    >
      <div className="flex flex-col gap-6">
        {/* ── 검색 조건 영역 ── */}
        <div className="rounded-xl border border-input px-8 py-6">
          <div className="flex flex-col gap-6">
            {/* 키워드 검색 */}
            <div className="flex items-center gap-6">
              <span className="min-w-[72px] text-body-1">키워드</span>
              <div className="flex gap-2">
                <SelectBox
                  items={SEARCH_FIELD_OPTIONS}
                  value={draft.searchField}
                  onChange={(v) =>
                    setDraft((prev) => ({
                      ...prev,
                      searchField: v as typeof draft.searchField,
                      keyword: '',
                    }))
                  }
                  width="w-[140px]"
                  size="sm"
                  ariaLabel="검색 필드"
                />
                <Input
                  value={draft.keyword}
                  onChange={(e) => setDraft((prev) => ({ ...prev, keyword: e.target.value }))}
                  onKeyDown={handleKeyDown}
                  placeholder={PLACEHOLDER_MAP[draft.searchField]}
                  size="sm"
                  endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                  wrapperClassName="w-[560px]"
                  className="w-[560px]"
                />
              </div>
            </div>

            {/* 참가 상태 + 행사 권한 */}
            <div className="flex gap-[60px]">
              <div className="flex items-center gap-6">
                <span className="min-w-[72px] text-body-1">참가 상태</span>
                <div className="flex items-center gap-5">
                  {participationStatusOptions.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <Checkbox
                        id={`ps-${opt.value}`}
                        checked={draft.participationStatus.includes(opt.value)}
                        onCheckedChange={(c) => handleParticipationStatusChange(opt.value, !!c)}
                      />
                      <label
                        htmlFor={`ps-${opt.value}`}
                        className="cursor-pointer select-none text-body-2"
                      >
                        {opt.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <span className="min-w-[56px] text-body-1">행사 권한</span>
                <div className="flex items-center gap-5">
                  {eventRoleCheckOptions.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <Checkbox
                        id={`er-${opt.value}`}
                        checked={draft.eventRole.includes(opt.value)}
                        onCheckedChange={(c) => handleEventRoleChange(opt.value, !!c)}
                      />
                      <label
                        htmlFor={`er-${opt.value}`}
                        className="cursor-pointer select-none text-body-2"
                      >
                        {opt.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 조직 + 직급/직책 + 버튼 */}
            <div className="flex items-center justify-between">
              <div className="flex gap-[60px]">
                <div className="flex items-center gap-6">
                  <span className="min-w-[72px] text-body-1">조직</span>
                  <TreeMultiSelect
                    data={orgnzTreeData}
                    value={draft.orgnz}
                    onChange={(v) => setDraft((prev) => ({ ...prev, orgnz: v }))}
                    placeholder="조직 전체"
                    width="min-w-[134px] w-max max-w-[300px]"
                    contentHeight="max-h-[280px]"
                  />
                </div>
                <div className="flex items-center gap-6">
                  <span className="min-w-[56px] text-body-1">직급 / 직책</span>
                  <div className="flex gap-2">
                    <MultiSelectBox
                      items={officePositionOptions}
                      placeholder="직급 전체"
                      value={draft.officePosition}
                      onChange={handleOfficePositionChange}
                      width="w-[134px]"
                    />
                    <MultiSelectBox
                      items={officeDutyOptions}
                      placeholder="직책 전체"
                      value={draft.officeDuty}
                      onChange={handleOfficeDutyChange}
                      width="w-[134px]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="muted"
                  size="default"
                  className="whitespace-nowrap"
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
        </div>

        {/* ── 그리드 툴바 ── */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-body-5">
            <span className="font-medium text-gray-3">조회 결과</span>
            <span className="font-semibold text-primary-100">{totalCount}</span>
            <span className="font-medium text-gray-3">건</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="muted"
              size="default"
              className="gap-1"
              onClick={handleDownload}
              disabled={isDownloading || !eventCode}
            >
              <img src="/images/common/icon_download.svg" alt="" className="w-4 h-4" />
              엑셀 다운로드
            </Button>
            <SelectBox
              items={PAGE_SIZE_OPTIONS}
              value={String(pageSize)}
              onChange={handlePageSizeChange}
              width="w-[134px]"
              size="sm"
              ariaLabel="페이지 단위"
            />
          </div>
        </div>

        {/* ── 데이터 그리드 ── */}
        <div className="h-[400px] flex flex-col min-h-0">
          <DataGrid<EventUnsignedParticipantListDtoV1>
            data={list}
            columns={columns}
            dataItemKey="userClientNo"
            sortable
            bordered
            roundedTop
            pageable={false}
            resizable
            totalCount={totalCount}
            skip={(pageNum - 1) * pageSize}
            pageSize={pageSize}
            isLoading={isFetching}
            className="flex-1 min-h-0 h-full"
          >
            <DataGridEmpty type="member" />
          </DataGrid>
        </div>

        {Math.ceil(totalCount / pageSize) > 1 && (
          <Pagination
            currentPage={pageNum}
            totalPages={Math.ceil(totalCount / pageSize)}
            totalCount={totalCount}
            pageSize={pageSize}
            onPageChange={setPageNum}
          />
        )}
      </div>
    </Popup>
  )
}

UnsignedParticipantModal.displayName = 'UnsignedParticipantModal'
