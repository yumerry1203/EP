import { useCodeList } from '@repo/common-code'
import { useEffect, useMemo, useState } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { ParticipantDualPanelModal } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelModal'
import { ParticipantDualPanelSection } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelSection'
import { mergeSelectedIntoSchedule } from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import { useParticipantDualPanel } from '@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel'
import { makeParticipantColumns } from '@/features/event/schedule/participant/ParticipantColumns'
import { usePersonnelManagement } from '@/features/event/schedule/participant/usePersonnelManagement'
import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'
import { type InfoCardHeaderItem } from '@/shared/ui/info-card-header'

type PersonnelManagementModalBaseProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  scheduleCode?: string
  hasTabs: boolean
  showHeader: boolean
  headerItems?: InfoCardHeaderItem[]
  /** 왼쪽 DataGrid 선택(체크박스). 기본 true */
  leftTableSelectable?: boolean
  leftTableTitle: string
  cancelText: string
  confirmText: string
}

type PersonnelManagementModalProps =
  | (PersonnelManagementModalBaseProps & {
      /** true면 왼쪽 테이블만 표시(이동 버튼·오른쪽 테이블 숨김) */
      singleTable: true
      rightTableSelectable?: never
      rightTableTitle?: never
    })
  | (PersonnelManagementModalBaseProps & {
      singleTable?: false
      /** 오른쪽 DataGrid 선택. 기본 true */
      rightTableSelectable?: boolean
      rightTableTitle?: string
    })

// ─── Component ────────────────────────────────────────────────────────────────

export const PersonnelManagementModal = ({
  open,
  onOpenChange,
  title,
  scheduleCode,
  hasTabs,
  showHeader,
  headerItems,
  singleTable = false,
  leftTableSelectable = true,
  rightTableSelectable = true,
  leftTableTitle,
  rightTableTitle = '일정 참가자 목록',
  cancelText,
  confirmText,
}: PersonnelManagementModalProps) => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { map: positionMap } = useCodeList('OFFICE_POSITION')
  const { map: dutyMap } = useCodeList('OFFICE_DUTY')
  const { handleDownload: handleDownloadFailList, isDownloading: isDownloadingFailList } =
    useDownloadBulkFailList('일정참가자_업로드실패내역.xlsx')
  const [bulkUploadResult, setBulkUploadResult] = useState<BulkUploadResultSummary | null>(null)

  useEffect(() => {
    if (!open) setBulkUploadResult(null)
  }, [open])

  const {
    allParticipants,
    initialScheduleParticipants,
    isLoadingParticipants,
    saveIndividual,
    uploadBulk,
    downloadTemplate,
    isSaving,
    isUploadingExcel,
    isDownloadingTemplate,
  } = usePersonnelManagement({
    scheduleCode,
    eventCode: selectedEventCode ?? undefined,
    open,
    onSuccess: () => {
      onOpenChange(false)
    },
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
    orgnzOptions: departmentOptions,
    filteredAllParticipants,
    filteredScheduleParticipants,
    registeredKeys,
    handleAllSelectionChange,
    handleAllHeaderSelectionChange,
    handleScheduleSelectionChange,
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

  const columns = useMemo(
    () => makeParticipantColumns(positionMap, dutyMap),
    [positionMap, dutyMap]
  )

  const alwaysDisabled = isLoadingParticipants || isSaving || isUploadingExcel

  const isConfirmDisabled = ({
    tab,
    uploadedFile,
    uploadedFileError,
  }: {
    tab: 'individual' | 'bulk'
    uploadedFile: File | null
    uploadedFileError: string
  }) => {
    if (!hasTabs) return false
    // 개별 탭: 0명(전원 해제)도 저장 허용 — 서버 SELECTED + 빈 userClientNoList = 전원 해제(spec상 optional)
    return tab === 'individual' ? false : !uploadedFile || Boolean(uploadedFileError)
  }

  const handleConfirm = async ({
    tab,
    uploadedFile,
  }: {
    tab: 'individual' | 'bulk'
    uploadedFile: File | null
  }) => {
    if (!hasTabs) {
      onOpenChange(false)
      return
    }
    if (tab === 'individual') {
      // 좌측만 선택하고 이동을 누르지 않은 경우 — 등록 시점에 우측 목록으로 반영
      const participantsToSave = mergeSelectedIntoSchedule(
        scheduleParticipants,
        filteredAllParticipants,
        allSelectedIds,
      )
      // 0명도 전송 — 우측을 모두 비운 뒤 등록하면 SELECTED 빈 목록으로 전원 해제(spec상 optional)
      await saveIndividual(participantsToSave.map((p) => p.userClientNo))
    } else {
      if (!uploadedFile) return
      const outcome = await uploadBulk(uploadedFile)
      if (outcome.failed) setBulkUploadResult(outcome.failed)
    }
  }

  const handleReset = () => {
    resetSelectionsAndFilters()
    resetPanelData()
  }

  return (
    <>
    <ParticipantDualPanelModal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      showTabs={hasTabs}
      cancelText={cancelText}
      confirmText={confirmText}
      alwaysDisabled={alwaysDisabled}
      isConfirmDisabled={isConfirmDisabled}
      onConfirm={handleConfirm}
      onReset={handleReset}
      onDownloadTemplate={downloadTemplate}
      isDownloadingTemplate={isDownloadingTemplate}
    >
      <ParticipantDualPanelSection
        showHeader={showHeader}
        headerItems={headerItems}
        singleTable={singleTable}
        leftTableTitle={leftTableTitle}
        rightTableTitle={rightTableTitle}
        filteredAllParticipants={filteredAllParticipants}
        allSearchName={allSearchName}
        onAllSearchNameChange={setAllSearchName}
        allDepartment={allDepartment}
        onAllDepartmentChange={setAllDepartment}
        departmentOptions={departmentOptions}
        columns={columns}
        leftTableSelectable={leftTableSelectable}
        allSelectedIds={allSelectedIds}
        disabledKeys={registeredKeys}
        onAllSelectionChange={handleAllSelectionChange}
        onAllHeaderSelectionChange={handleAllHeaderSelectionChange}
        onMoveToSchedule={handleMoveToSchedule}
        rightTableSelectable={rightTableSelectable}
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
    </ParticipantDualPanelModal>
    <BulkUploadResultPopup
      open={bulkUploadResult !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) setBulkUploadResult(null)
      }}
      result={bulkUploadResult ?? { successCount: 0, failCount: 0, rows: [] }}
      title="일정 참가자 일괄 등록 결과"
      onDownload={
        bulkUploadResult?.failListKey
          ? () => handleDownloadFailList(bulkUploadResult.failListKey!)
          : undefined
      }
      isDownloading={isDownloadingFailList}
    />
    </>
  )
}
PersonnelManagementModal.displayName = 'PersonnelManagementModal'
