import type { ParticipantInfo } from '@/features/event/schedule/types'
import { SelectBox } from '@/shared/components/combobox'
import type {
  DataGridColumn,
  DataGridHeaderSelectionChangeEvent,
  DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { InfoCardHeader, type InfoCardHeaderItem } from '@/shared/ui/info-card-header'
import { Input } from '@/shared/ui/input'

interface ParticipantDualPanelSectionProps {
  showHeader: boolean
  headerItems?: InfoCardHeaderItem[]
  singleTable: boolean
  leftTableTitle: string
  rightTableTitle?: string
  filteredAllParticipants: ParticipantInfo[]
  allSearchName: string
  onAllSearchNameChange: (value: string) => void
  allDepartment: string
  onAllDepartmentChange: (value: string) => void
  departmentOptions: Array<{ value: string; label: string }>
  columns: DataGridColumn<ParticipantInfo>[]
  leftTableSelectable: boolean
  allSelectedIds: Set<string>
  /** 좌측 DataGrid 체크박스 비활성 키 집합 — 우측에 이미 등록된 행 */
  disabledKeys?: ReadonlySet<string>
  onAllSelectionChange: (event: DataGridSelectionChangeEvent<ParticipantInfo>) => void
  /** 좌측 그리드 헤더 전체선택 (옵션 — 미전달 시 헤더 체크박스는 onSelectionChange 경로만) */
  onAllHeaderSelectionChange?: (event: DataGridHeaderSelectionChangeEvent) => void
  onMoveToSchedule: () => void
  rightTableSelectable: boolean
  filteredScheduleParticipants: ParticipantInfo[]
  scheduleSelectedIds: Set<string>
  onDeleteSelected: () => void
  scheduleSearchName: string
  onScheduleSearchNameChange: (value: string) => void
  scheduleDepartment: string
  onScheduleDepartmentChange: (value: string) => void
  onScheduleSelectionChange: (event: DataGridSelectionChangeEvent<ParticipantInfo>) => void
  /** 우측 그리드 헤더 전체선택 (옵션) */
  onScheduleHeaderSelectionChange?: (event: DataGridHeaderSelectionChangeEvent) => void
}

export const ParticipantDualPanelSection = ({
  showHeader,
  headerItems,
  singleTable,
  leftTableTitle,
  rightTableTitle = '일정 참가자 목록',
  filteredAllParticipants,
  allSearchName,
  onAllSearchNameChange,
  allDepartment,
  onAllDepartmentChange,
  departmentOptions,
  columns,
  leftTableSelectable,
  allSelectedIds,
  disabledKeys,
  onAllSelectionChange,
  onAllHeaderSelectionChange,
  onMoveToSchedule,
  rightTableSelectable,
  filteredScheduleParticipants,
  scheduleSelectedIds,
  onDeleteSelected,
  scheduleSearchName,
  onScheduleSearchNameChange,
  scheduleDepartment,
  onScheduleDepartmentChange,
  onScheduleSelectionChange,
  onScheduleHeaderSelectionChange,
}: ParticipantDualPanelSectionProps) => {
  return (
    <div className="space-y-10">
      {showHeader && headerItems && headerItems.length > 0 && (
        <InfoCardHeader items={headerItems} />
      )}
      <div className={cn('flex h-full flex-1', !singleTable && 'space-x-4')}>
        <div
          className={cn(
            'flex flex-col space-y-3',
            singleTable ? 'w-full min-w-0' : 'min-w-0 flex-1'
          )}
        >
          <span className="text-body-1">{leftTableTitle}</span>
          <div className="flex flex-col overflow-hidden overflow-y-auto rounded-xl border border-input bg-muted">
            <div className="flex items-center justify-between px-6 py-4">
              <span className="text-body-4 text-gray-3">
                총{' '}
                <span className="ml-2 text-primary-100">{filteredAllParticipants.length}</span>
                건
              </span>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="참가자명(별명) 검색"
                  value={allSearchName}
                  onChange={(e) => onAllSearchNameChange(e.target.value)}
                  size="sm"
                  wrapperClassName="w-[180px]"
                  className="w-[180px] pr-10 focus-visible:pr-10"
                  endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                />
                <SelectBox
                  items={departmentOptions}
                  value={allDepartment}
                  onChange={onAllDepartmentChange}
                  placeholder="조직 선택"
                  size="sm"
                  width="min-w-[120px]"
                />
              </div>
            </div>
            <DataGrid
              data={filteredAllParticipants}
              columns={columns}
              selectable={leftTableSelectable}
              dataItemKey="userCode"
              selectedKeys={allSelectedIds}
              disabledKeys={disabledKeys}
              pageable={false}
              onSelectionChange={leftTableSelectable ? onAllSelectionChange : undefined}
              onHeaderSelectionChange={
                leftTableSelectable ? onAllHeaderSelectionChange : undefined
              }
              borderless
              bordered
              className="h-[312px] overflow-y-auto"
            />
          </div>
        </div>
        {!singleTable ? (
          <>
            <div className="flex items-center">
              <Button
                variant="muted"
                size="sm"
                onClick={onMoveToSchedule}
                disabled={!leftTableSelectable || allSelectedIds.size === 0}
                className="h-10 w-10"
              >
                <img
                  src="/images/common/icon_nav_arrow_down.svg"
                  alt="이동"
                  className="h-5 w-5 rotate-[270deg]"
                />
              </Button>
            </div>
            <div className="flex min-w-0 flex-1 flex-col space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-body-1">{rightTableTitle}</span>
              </div>
              <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-input bg-muted">
                <div className="flex items-center justify-between px-6 py-4">
                  <div className="flex items-center gap-2">
                    {rightTableSelectable && scheduleSelectedIds.size > 0 ? (
                      <Button variant="border" size="sm" onClick={onDeleteSelected}>
                        선택 삭제
                      </Button>
                    ) : null}
                    <span className="text-body-4 text-gray-3">
                      총{' '}
                      <span className="ml-2 text-primary-100">
                        {filteredScheduleParticipants.length}
                      </span>
                      건
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="참가자명(별명) 검색"
                      value={scheduleSearchName}
                      onChange={(e) => onScheduleSearchNameChange(e.target.value)}
                      size="sm"
                      wrapperClassName="w-[180px]"
                      className="w-[180px] pr-10 focus-visible:pr-10"
                      endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                    />
                    <SelectBox
                      items={departmentOptions}
                      value={scheduleDepartment}
                      onChange={onScheduleDepartmentChange}
                      placeholder="조직 선택"
                      size="sm"
                      width="min-w-[120px]"
                    />
                  </div>
                </div>
                <DataGrid
                  data={filteredScheduleParticipants}
                  columns={columns}
                  selectable={rightTableSelectable}
                  dataItemKey="userCode"
                  selectedKeys={scheduleSelectedIds}
                  pageable={false}
                  onSelectionChange={
                    rightTableSelectable ? onScheduleSelectionChange : undefined
                  }
                  onHeaderSelectionChange={
                    rightTableSelectable ? onScheduleHeaderSelectionChange : undefined
                  }
                  borderless
                  bordered
                  className="h-[312px] overflow-y-auto"
                >
                  <DataGridEmpty message="접수대상자를 추가해 주세요." className="h-[312px]" />
                </DataGrid>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
ParticipantDualPanelSection.displayName = 'ParticipantDualPanelSection'
