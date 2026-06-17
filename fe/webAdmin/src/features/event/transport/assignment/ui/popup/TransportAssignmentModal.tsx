import type { EventTransportListItem } from '@repo/api/event-transport'
import { useMemo } from 'react'

import { SelectBox } from '@/shared/components/combobox'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { InfoCardHeader } from '@/shared/ui/info-card-header'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

import { useTransportAssignmentPanel } from '../../useTransportAssignmentPanel'
import {
  buildAssignedGridColumns,
  buildParticipantGridColumns,
} from '../TransportAssignmentGridColumns'

const truncate7 = (text: string | null | undefined): string =>
  text && text.length > 7 ? `${text.slice(0, 7)}…` : (text ?? '')

const InfoCardIcon = ({ src }: { src: string }) => (
  <div className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-disabled-background p-1">
    <img src={src} alt="" className="size-4" aria-hidden />
  </div>
)

const ResultCountLabel = ({ count }: { count: number }) => (
  <div className="flex items-center gap-2 text-body-4 text-gray-3">
    <span className="font-medium">조회 결과</span>
    <span className="flex items-center">
      <span className="font-semibold text-primary-100">{count}</span>
      <span className="font-medium">건</span>
    </span>
  </div>
)

interface TransportAssignmentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventScheduleNo: number
  eventTransportNo: number
  scheduleName: string
  scheduleDeparturePlaceName?: string | null
  scheduleArrivalPlaceName?: string | null
  transportInfo: EventTransportListItem
}

export const TransportAssignmentModal = ({
  open,
  onOpenChange,
  eventScheduleNo,
  eventTransportNo,
  scheduleName,
  scheduleDeparturePlaceName,
  scheduleArrivalPlaceName,
  transportInfo,
}: TransportAssignmentModalProps) => {
  const {
    searchKeyword,
    setSearchKeyword,
    orgnzNo,
    setOrgnzNo,
    unassignedOnly,
    setUnassignedOnly,
    orgnzItems,
    participantGridData,
    pendingAssignedItems,
    isLoading,
    isAssignedGridLoading,
    seatCapacityCount,
    selectedParticipantNos,
    selectedAssignedNos,
    participantSelectedKeys,
    assignedSelectedKeys,
    pendingAssignedKeys,
    handleParticipantSelection,
    handleParticipantHeaderSelection,
    handleAssignedSelection,
    handleAssignedHeaderSelection,
    handleAssign,
    handleDeleteAssigned,
    handleAssignButtonClick,
    isAssigning,
    isPending,
    showReassignConfirm,
    setShowReassignConfirm,
    handleForceReassign,
    handleCancelReassign,
    transportTypeLine,
    routeLine,
  } = useTransportAssignmentPanel({
    open,
    eventScheduleNo,
    eventTransportNo,
    transportInfo,
    scheduleDeparturePlaceName,
    scheduleArrivalPlaceName,
    onOpenChange,
  })

  const participantColumns = useMemo(() => buildParticipantGridColumns(), [])
  const assignedColumns = useMemo(() => buildAssignedGridColumns(), [])

  const headerItems = useMemo(
    () => [
      {
        icon: <InfoCardIcon src="/images/icons/icon_calendar_circle.svg" />,
        title: '일정',
        value: (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="block w-full min-w-0 cursor-default truncate text-left text-body-2 text-gray-4">
                {scheduleName}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-sm break-words text-left">
              {scheduleName}
            </TooltipContent>
          </Tooltip>
        ),
        className: 'shrink-0 w-[441px]',
      },
      {
        icon: <InfoCardIcon src="/images/icons/icon_clock_circle.svg" />,
        title: '교통수단',
        value: (
          <div className="flex min-w-0 items-center text-body-2 text-gray-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="min-w-0 truncate">{transportTypeLine}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-sm break-words text-left">
                {transportTypeLine}
              </TooltipContent>
            </Tooltip>
            <div className="mx-4 h-[14px] w-px shrink-0 bg-input" />
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center">
                  <span className="whitespace-nowrap">{truncate7(scheduleDeparturePlaceName)}</span>
                  <img
                    src="/images/icons/icon_arrow.svg"
                    alt=""
                    className="mx-2 h-3.5 w-3.5 shrink-0"
                    aria-hidden
                  />
                  <span className="whitespace-nowrap">{truncate7(scheduleArrivalPlaceName)}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-sm break-words text-left">
                {routeLine || '—'}
              </TooltipContent>
            </Tooltip>
            <div className="mx-4 h-[14px] w-px shrink-0 bg-input" />
            <span className="whitespace-nowrap">{seatCapacityCount}석</span>
          </div>
        ),
      },
    ],
    [
      routeLine,
      scheduleName,
      seatCapacityCount,
      transportTypeLine,
      scheduleDeparturePlaceName,
      scheduleArrivalPlaceName,
    ],
  )

  return (
    <>
      <Popup
        open={open}
        onOpenChange={onOpenChange}
        title="선택 교통수단 인원 배정"
        size="lg"
        cancelText="취소"
        confirmText="배정"
        confirmDisabled={isAssigning || isPending}
        onConfirm={handleAssignButtonClick}
        onCancel={() => onOpenChange(false)}
      >
        <div className="flex w-full max-w-[1144px] flex-col gap-10 pb-10">
          <InfoCardHeader items={headerItems} />

          <div className="flex min-w-0 gap-4">
            {/* 좌측: 일정 참가자 목록 */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-body-1">일정 참가자 목록</span>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="unassignedOnly"
                    checked={unassignedOnly}
                    onCheckedChange={(v) => setUnassignedOnly(!!v)}
                  />
                  <label htmlFor="unassignedOnly" className="cursor-pointer text-body-2 text-gray-3">
                    미배정 인원만 조회
                  </label>
                </div>
              </div>
              <div className="flex h-[428px] flex-col overflow-hidden rounded-xl border border-input">
                <div className="flex h-[68px] shrink-0 items-center justify-between bg-muted px-6">
                  <ResultCountLabel count={participantGridData.length} />
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="행사 인원 검색"
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      size="sm"
                      endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                      className="w-[180px]"
                    />
                    <SelectBox
                      items={[{ value: '', label: '전체 조직' }, ...orgnzItems]}
                      value={orgnzNo ? String(orgnzNo) : ''}
                      onChange={(v) => setOrgnzNo(v ? Number(v) : undefined)}
                      placeholder="조직 선택"
                      size="sm"
                      width="w-[120px]"
                    />
                  </div>
                </div>
                <DataGrid
                  data={participantGridData}
                  columns={participantColumns}
                  selectable
                  virtualized
                  dataItemKey="userClientNo"
                  selectedKeys={participantSelectedKeys}
                  disabledKeys={pendingAssignedKeys}
                  pageable={false}
                  isLoading={isLoading}
                  onSelectionChange={handleParticipantSelection}
                  onHeaderSelectionChange={handleParticipantHeaderSelection}
                  bordered
                  borderless
                  resizable
                  className="min-h-0 flex-1"
                >
                  <DataGridEmpty type="inquiry" />
                </DataGrid>
              </div>
            </div>

            {/* 이동 버튼 */}
            <div className="flex items-center">
              <Button
                variant="common"
                size="sm"
                onClick={handleAssign}
                disabled={selectedParticipantNos.size === 0}
                className="h-10 w-10"
              >
                <img
                  src="/images/common/icon_nav_arrow_down.svg"
                  alt="이동"
                  className="h-5 w-5 rotate-[270deg]"
                />
              </Button>
            </div>

            {/* 우측: 배정 인원 목록 */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-body-1">배정 인원 목록</span>
              </div>
              <div className="flex h-[428px] flex-col overflow-hidden rounded-xl border border-input">
                <div className="flex h-[68px] shrink-0 items-center bg-muted px-6">
                  <ResultCountLabel count={pendingAssignedItems.length} />
                  {selectedAssignedNos.size > 0 && (
                    <Button
                      variant="border"
                      size="sm"
                      onClick={handleDeleteAssigned}
                      className="ml-auto"
                    >
                      선택 삭제
                    </Button>
                  )}
                </div>
                <DataGrid
                  data={pendingAssignedItems}
                  columns={assignedColumns}
                  selectable
                  virtualized
                  dataItemKey="userClientNo"
                  selectedKeys={assignedSelectedKeys}
                  pageable={false}
                  isLoading={isAssignedGridLoading}
                  onSelectionChange={handleAssignedSelection}
                  onHeaderSelectionChange={handleAssignedHeaderSelection}
                  bordered
                  borderless
                  className="min-h-0 flex-1"
                >
                  <div className="flex h-full flex-col items-center justify-center gap-6 text-center text-body-2 text-gray-2">
                    <div>아직 배정된 인원이 없습니다.</div>
                    <div>
                      일정 참가자 목록에서
                      <br />
                      교통 수단에 배정할 인원을 선택한 후
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-[30px] w-[30px] items-center justify-center rounded-sm border border-input bg-white">
                        <img
                          src="/images/common/icon_nav_arrow_down.svg"
                          alt="이동"
                          className="w-[14px] rotate-[270deg]"
                        />
                      </div>
                      버튼을 눌러 주세요.
                    </div>
                  </div>
                </DataGrid>
              </div>
            </div>
          </div>
        </div>
      </Popup>

      {/* 재배정 확인 팝업 (37404) */}
      <Popup
        open={showReassignConfirm}
        onOpenChange={setShowReassignConfirm}
        title="교통수단 재배정"
        size="sm"
        confirmText="예"
        cancelText="아니요"
        onConfirm={handleForceReassign}
        onCancel={handleCancelReassign}
      >
        <p className="text-body-2 text-gray-3">
          이미 다른 교통수단에 배정된 인원이 포함되어 있습니다.
          <br />
          해당 인원을 선택한 교통수단으로 변경하시겠습니까?
        </p>
      </Popup>
    </>
  )
}

TransportAssignmentModal.displayName = 'TransportAssignmentModal'
