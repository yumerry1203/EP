import type { EventRoomAssignmentListDtoV1, EventRoomListDtoV1 } from '@repo/api/event-room'
import { useCodeList } from '@repo/common-code'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useAllEventRoomsForStay } from '@/entities/event/room/fetchAllEventRoomList'
import {
  useGetEventRoomPreAssignedParticipants,
  useGetEventRoomSelectedRoomAssignedGenders,
} from '@/entities/event/room/useGetEventRoomPreAssignedParticipants'
import { filterRoomsForManualAssignment } from '@/features/event/room/filterRoomsForManualAssignment'
import {
  buildParticipantColumns,
  buildRemainingColumnsWithAction,
  PRE_ASSIGNED_COLUMNS,
} from '@/features/event/room/manual-assign/ui/popup/ManualRoomAssignmentColumns'
import { useEventRoomManualAssignment } from '@/features/event/room/manual-assign/useEventRoomManualAssignment'
import type { RoomPreAssignedParticipantRow } from '@/features/event/room/types'
import { DataGrid, type DataGridSelectionChangeEvent } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'
export interface ManualRoomAssignmentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 메인 그리드에서 선택한 인원 */
  selectedParticipants: EventRoomAssignmentListDtoV1[]
  eventCode: string | null
  eventRoomStayNo: number | null
  stayDate: string | null
  /** 배정 API 성공 후 — 선택 초기화 등 (다음 모달 오픈 시 최신 목록과 맞추기) */
  onAssignSuccess?: () => void
}

export const ManualRoomAssignmentModal = ({
  open,
  onOpenChange,
  selectedParticipants,
  eventCode,
  eventRoomStayNo,
  stayDate,
  onAssignSuccess,
}: ManualRoomAssignmentModalProps) => {
  const { map: officePosition } = useCodeList('OFFICE_POSITION')
  const { map: officeDuty } = useCodeList('OFFICE_DUTY')
  const { alert } = useAlert()

  const [roomSearch, setRoomSearch] = useState('')
  const [selectedRoomNo, setSelectedRoomNo] = useState<number | null>(null)
  const [preAssignedModalOpen, setPreAssignedModalOpen] = useState(false)
  const [preAssignedRoom, setPreAssignedRoom] = useState<EventRoomListDtoV1 | null>(null)

  const handleRoomSelectionChange = useCallback(
    (e: DataGridSelectionChangeEvent<EventRoomListDtoV1>) => {
      setSelectedRoomNo(e.selectedRows[0]?.eventRoomNo ?? null)
    },
    []
  )

  const remainingColumnsWithAction = useMemo(
    () =>
      buildRemainingColumnsWithAction((dataItem) => {
        setPreAssignedRoom(dataItem)
        setPreAssignedModalOpen(true)
      }),
    []
  )

  const participantColumns = useMemo(
    () => buildParticipantColumns(officePosition, officeDuty),
    [officePosition, officeDuty]
  )

  const { handleAssignRoom, isPending: isAssignPending } = useEventRoomManualAssignment(
    eventCode,
    eventRoomStayNo,
    stayDate
  )

  const { data: allRooms = [], isFetching: isRoomsLoading } = useAllEventRoomsForStay(
    eventRoomStayNo,
    open
  )

  const { data: preAssignedParticipants = [], isFetching: isPreAssignedLoading } =
    useGetEventRoomPreAssignedParticipants({
      eventCode,
      stayDate,
      eventRoomNo: preAssignedRoom?.eventRoomNo ?? null,
      enabled: preAssignedModalOpen && preAssignedRoom != null,
    })

  const preAssignedRows = useMemo<RoomPreAssignedParticipantRow[]>(
    () =>
      preAssignedParticipants.map((item) => {
        const position = item.officePosition ? (officePosition[item.officePosition] ?? '') : ''
        const duty = item.officeDuty ? (officeDuty[item.officeDuty] ?? '') : ''

        return {
          id: String(item.userClientNo),
          name: item.nickname ?? '',
          rankDuty: `${position}${position && duty ? '/' : ''}${duty}` || '-',
          subOrgName: item.departmentName ?? '-',
        }
      }),
    [preAssignedParticipants, officePosition, officeDuty]
  )

  const eligibleRooms = useMemo(() => {
    const codes = selectedParticipants.map((p) => p.gender ?? null)
    return filterRoomsForManualAssignment(allRooms, codes)
  }, [allRooms, selectedParticipants])

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase()
    if (!q) return eligibleRooms
    return eligibleRooms.filter(
      (r) =>
        r.roomNumber.toLowerCase().includes(q) ||
        r.roomName.toLowerCase().includes(q) ||
        r.roomType.toLowerCase().includes(q)
    )
  }, [eligibleRooms, roomSearch])

  const selectedRoom = useMemo(
    () => filteredRooms.find((r) => r.eventRoomNo === selectedRoomNo) ?? null,
    [filteredRooms, selectedRoomNo]
  )

  const { refetch: refetchSelectedRoomAssignedGenders } =
    useGetEventRoomSelectedRoomAssignedGenders({
      eventCode,
      stayDate,
      eventRoomNo: selectedRoom?.eventRoomNo ?? null,
      enabled: false,
    })

  useEffect(() => {
    if (!open) {
      return
    }
    setRoomSearch('')
    setSelectedRoomNo(null)
    setPreAssignedModalOpen(false)
    setPreAssignedRoom(null)
  }, [open])

  const selectedParticipantGenderCodes = useMemo(
    () =>
      selectedParticipants
        .map((p) => String(p.gender ?? '').toUpperCase())
        .filter((code): code is 'M' | 'F' => code === 'M' || code === 'F'),
    [selectedParticipants]
  )

  const hasCompletedAssignedParticipants = useMemo(
    () => selectedParticipants.some((p) => p.assignmentStatus === 'C'),
    [selectedParticipants]
  )

  const proceedAfterPrimaryConfirm = async () => {
    const primaryConfirmed = await alert.confirm({
      title: MSG.room.manualAssignConfirmTitle,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!primaryConfirmed) return

    const assignedGenderResult = await refetchSelectedRoomAssignedGenders()
    const mergedGenders = new Set<'M' | 'F'>([
      ...selectedParticipantGenderCodes,
      ...(assignedGenderResult.data ?? []),
    ])

    if (mergedGenders.size > 1) {
      const genderConfirmed = await alert.confirm({
        title: MSG.room.manualAssignGenderMixedTitle,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!genderConfirmed) return
    }
    if (hasCompletedAssignedParticipants) {
      const completedConfirmed = await alert.confirm({
        title: MSG.room.manualAssignReassignTitle,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!completedConfirmed) return
    }
    await handleAssignConfirm(mergedGenders.size > 1)
  }

  const handleAssignConfirm = async (forceAssign = false) => {
    if (!selectedRoom || selectedParticipants.length === 0) return
    const success = await handleAssignRoom({
      eventRoomNo: selectedRoom.eventRoomNo,
      userClientNoList: selectedParticipants.map((p) => p.userClientNo),
      forceAssign,
    })
    if (success) {
      onAssignSuccess?.()
      onOpenChange(false)
    }
  }

  const confirmDisabled =
    !selectedRoom ||
    selectedParticipants.length === 0 ||
    isAssignPending ||
    isRoomsLoading ||
    eventCode == null ||
    eventRoomStayNo == null

  return (
    <>
      <Popup
        open={open}
        onOpenChange={onOpenChange}
        title="객실 수동 배정"
        size="md"
        cancelText="취소"
        confirmText="등록"
        confirmDisabled={confirmDisabled}
        onConfirm={proceedAfterPrimaryConfirm}
      >
        <div className="flex flex-col gap-10 pb-2">
          <div className="flex flex-col gap-3">
            <h3 className="text-title-6 text-gray-3">선택 행사 인원</h3>
            <div className="flex flex-col overflow-hidden rounded-xl border border-input">
              <div className="border-b border-input bg-muted p-6">
                <p className="text-body-4 text-gray-3">
                  총 <span className="text-primary">{selectedParticipants.length}</span>명
                </p>
              </div>
              <DataGrid<EventRoomAssignmentListDtoV1>
                data={selectedParticipants}
                columns={participantColumns}
                dataItemKey="userClientNo"
                pageable={false}
                sortable={false}
                bordered
                borderless
                className="h-[263px] overflow-y-auto"
              />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-1 text-title-6 text-gray-3">
              잔여 객실 목록
              <Tooltip>
                <TooltipContent side="bottom" align="start">
                  <ul className="list-disc pl-4">
                    <li>선택한 인원을 한 객실에 모두 배정할 수 있는 객실만 조회됩니다.</li>
                    <li>기배정된 인원이 있는 객실의 경우, 기배정 인원의 성별 정보가 표기됩니다.</li>
                  </ul>
                </TooltipContent>
              </Tooltip>
            </h3>
            <div className="flex flex-col overflow-hidden rounded-xl border border-input">
              <div className="border-b border-input bg-muted px-6 py-3.5">
                <div className="flex items-center justify-between">
                  <p className="flex shrink-0 text-body-4 text-gray-3">
                    총 &nbsp;
                    <span className="text-body-3 text-primary">{filteredRooms.length}</span>건
                  </p>
                  <div className="flex shrink-0">
                    <Input
                      value={roomSearch}
                      onChange={(e) => setRoomSearch(e.target.value)}
                      placeholder="객실 번호 검색"
                      size="sm"
                      endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
                      className="w-[180px]"
                    />
                  </div>
                </div>
              </div>
              <DataGrid<EventRoomListDtoV1>
                data={filteredRooms}
                columns={remainingColumnsWithAction}
                pageable={false}
                sortable={false}
                dataItemKey="eventRoomNo"
                selectedKey={selectedRoomNo != null ? String(selectedRoomNo) : null}
                bordered
                borderless
                className={
                  filteredRooms.length === 0
                    ? 'h-[320px] overflow-hidden'
                    : 'max-h-[320px] overflow-y-auto overflow-x-hidden'
                }
                isLoading={isRoomsLoading}
                onSelectionChange={handleRoomSelectionChange}
              >
                <DataGridEmpty type="room2" className="min-h-[220px]" />
              </DataGrid>
            </div>
          </div>
        </div>
      </Popup>
      <Dialog
        open={preAssignedModalOpen}
        onOpenChange={(next) => {
          setPreAssignedModalOpen(next)
          if (!next) setPreAssignedRoom(null)
        }}
      >
        <DialogContent className="max-w-[520px] gap-0 rounded-xl border bg-background p-0 pb-7 pt-8 shadow-lg">
          <DialogHeader className="space-y-0 px-7">
            <DialogTitle className="text-center text-title-4 font-semibold text-foreground">
              기배정 인원
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4 px-7">
            <DataGrid<RoomPreAssignedParticipantRow>
              data={preAssignedRows}
              columns={PRE_ASSIGNED_COLUMNS}
              dataItemKey="id"
              pageable={false}
              sortable={false}
              bordered
              borderless
              isLoading={isPreAssignedLoading}
              className="max-h-[280px] overflow-y-auto"
            >
              <DataGridEmpty type="room2" className="min-h-[180px]" />
            </DataGrid>
          </div>
          <DialogFooter className="mt-8 flex flex-row items-center justify-center px-7 sm:justify-center">
            <Button
              type="button"
              variant="default"
              size="lg"
              className="min-w-[206px]"
              onClick={() => {
                setPreAssignedModalOpen(false)
                setPreAssignedRoom(null)
              }}
            >
              확인
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

ManualRoomAssignmentModal.displayName = 'ManualRoomAssignmentModal'
