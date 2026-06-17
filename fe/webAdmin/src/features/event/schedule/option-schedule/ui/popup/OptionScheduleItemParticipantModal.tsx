import { useCodeList } from '@repo/common-code'
import { useEffect, useMemo } from 'react'

import { ParticipantDualPanelSection } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelSection'
import { makeOptionScheduleParticipantColumns } from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import { useParticipantDualPanel } from '@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel'
import { type InfoCardHeaderItem } from '@/shared/ui/info-card-header'
import { Popup } from '@/shared/ui/popup'

import { useOptionScheduleItemParticipantManagement } from '../../useOptionScheduleItemParticipantManagement'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  optionScheduleItemNo: number | undefined
  optionScheduleNo: number | undefined
  /** InfoCardHeader 표시용 항목명 */
  itemTitle?: string
  /** InfoCardHeader 표시용 일정일시 */
  itemTime?: string
}

/**
 * 옵션일정 아이템 참가자 등록 모달.
 *
 * SET 레벨 접수 대상자(OptionScheduleTargetModal)와 독립적으로
 * ITEM 레벨 참가자 API(`/event/option-schedule/participant/*`)를 사용한다.
 */
export const OptionScheduleItemParticipantModal = ({
  open,
  onOpenChange,
  optionScheduleItemNo,
  optionScheduleNo,
  itemTitle,
  itemTime,
}: Props) => {
  const { allParticipants, initialScheduleParticipants, isLoadingParticipants, save, isSaving } =
    useOptionScheduleItemParticipantManagement({
      optionScheduleItemNo,
      optionScheduleNo,
      open,
      onSuccess: () => onOpenChange(false),
    })

  const {
    scheduleParticipants,
    allSelectedIds,
    scheduleSelectedIds,
    allSearchName,
    setAllSearchName,
    scheduleSearchName,
    setScheduleSearchName,
    allDepartment,
    setAllDepartment,
    scheduleDepartment,
    setScheduleDepartment,
    orgnzOptions,
    filteredAllParticipants,
    filteredScheduleParticipants,
    registeredKeys,
    handleAllSelectionChange,
    handleScheduleSelectionChange,
    handleAllHeaderSelectionChange,
    handleScheduleHeaderSelectionChange,
    handleMoveToSchedule,
    handleDeleteSelected,
    resetSelectionsAndFilters,
    resetPanelData,
  } = useParticipantDualPanel({
    allParticipants,
    initialScheduleParticipants,
    trackAvailable: true,
  })

  const { map: officePositionMap } = useCodeList('OFFICE_POSITION')
  const { map: officeDutyMap } = useCodeList('OFFICE_DUTY')
  const columns = useMemo(
    () => makeOptionScheduleParticipantColumns(officePositionMap, officeDutyMap),
    [officePositionMap, officeDutyMap],
  )

  useEffect(() => {
    if (!open) {
      resetSelectionsAndFilters()
      resetPanelData()
    }
  }, [open, resetSelectionsAndFilters, resetPanelData])

  const headerItems: InfoCardHeaderItem[] = [
    {
      icon: <img src="/images/icons/icon_calendar_circle.svg" className="h-6 w-6" />,
      title: '항목명',
      value: itemTitle ?? '-',
    },
    {
      icon: <img src="/images/icons/icon_clock_circle.svg" className="h-6 w-6" />,
      title: '일정일시',
      value: itemTime ?? '-',
    },
  ]

  const handleConfirm = () => {
    void save(scheduleParticipants.map((p) => p.userCode))
  }

  const confirmDisabled = isLoadingParticipants || isSaving

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="옵션일정 참가자 등록"
      cancelText="취소"
      confirmText="등록"
      confirmDisabled={confirmDisabled}
      onConfirm={handleConfirm}
      size="lg"
    >
      <ParticipantDualPanelSection
        showHeader={true}
        headerItems={headerItems}
        singleTable={false}
        leftTableTitle="접수 대상자 목록"
        rightTableTitle="옵션일정 참가자 목록"
        filteredAllParticipants={filteredAllParticipants}
        allSearchName={allSearchName}
        onAllSearchNameChange={setAllSearchName}
        allDepartment={allDepartment}
        onAllDepartmentChange={setAllDepartment}
        departmentOptions={orgnzOptions}
        columns={columns}
        leftTableSelectable={true}
        allSelectedIds={allSelectedIds}
        disabledKeys={registeredKeys}
        onAllSelectionChange={handleAllSelectionChange}
        onAllHeaderSelectionChange={handleAllHeaderSelectionChange}
        onMoveToSchedule={handleMoveToSchedule}
        rightTableSelectable={true}
        filteredScheduleParticipants={filteredScheduleParticipants}
        scheduleSelectedIds={scheduleSelectedIds}
        onDeleteSelected={handleDeleteSelected}
        scheduleSearchName={scheduleSearchName}
        onScheduleSearchNameChange={setScheduleSearchName}
        scheduleDepartment={scheduleDepartment}
        onScheduleDepartmentChange={setScheduleDepartment}
        onScheduleSelectionChange={handleScheduleSelectionChange}
        onScheduleHeaderSelectionChange={handleScheduleHeaderSelectionChange}
      />
    </Popup>
  )
}
OptionScheduleItemParticipantModal.displayName = 'OptionScheduleItemParticipantModal'
