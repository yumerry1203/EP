import { useCodeList } from '@repo/common-code'
import { useEffect, useMemo, useState } from 'react'

import type { OptionScheduleTargetBulkUploadOutcome } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetBulkUploadOutcome'
import { type RecipientTab, resolveTargetModalBehavior } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetModes'
import { ParticipantDualPanelModal } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelModal'
import { ParticipantDualPanelSection } from '@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelSection'
import { makeOptionScheduleParticipantColumns } from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import { useParticipantDualPanel } from '@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel'
import { useOptionSchedulePersonnelManagement } from '@/features/event/schedule/option-schedule/useOptionSchedulePersonnelManagement'
import { useOptionScheduleTargetManagement } from '@/features/event/schedule/option-schedule/useOptionScheduleTargetManagement'
import type { ParticipantInfo } from '@/features/event/schedule/types'
import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'
import { type InfoCardHeaderItem } from '@/shared/ui/info-card-header'

type OptionScheduleTargetModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Target REST API 스코프 (optionScheduleNo) */
  optionScheduleNo: number | undefined
  /** 엑셀 일괄등록 권한 anchor — tabs 모드(기존 세트 수정)에서 필수, staging 모드는 useStagingBulkUpload 경유로 미전달 */
  eventCode?: string
  /** 엑셀 일괄등록 기존 세트 정합 검증용 (optionScheduleCode) */
  optionScheduleCode: string | undefined
  title?: string
  confirmText?: string
  headerItems?: InfoCardHeaderItem[]
  /** false면 개별/일괄 탭 없이 이중 패널만 (일정 목록 「접수 대상자 정보」 진입) */
  hasTabs?: boolean
  /**
   * 신규 세트 등록 스테이징 모드 — 세트 PK 미존재 시 Target API 대신 후보(행사 참가자)를 주입받고,
   * 개별·일괄 선택 결과를 `onConfirm`/`onConfirmBulk` 으로 부모(세트 등록 폼)에 반환한다.
   */
  staging?: {
    candidates: ParticipantInfo[]
    initialSelected?: ParticipantInfo[]
    isLoading?: boolean
    /** 일괄 업로드 진행 중 여부 — confirm 버튼 비활성화용 */
    isBulkUploading?: boolean
    onConfirm: (selected: ParticipantInfo[]) => void
    /** 일괄(엑셀) 확정 — 파일 업로드·검증 후 staging 반영·모달 닫기(전체 성공 시) */
    onConfirmBulk?: (file: File) => Promise<OptionScheduleTargetBulkUploadOutcome>
  }
}

export const OptionScheduleTargetModal = ({
  open,
  onOpenChange,
  optionScheduleNo,
  eventCode,
  optionScheduleCode,
  title = '옵션일정 세트 접수 대상자',
  confirmText = '등록',
  headerItems,
  hasTabs = true,
  staging,
}: OptionScheduleTargetModalProps) => {
  const isStaging = staging != null
  const { handleDownload: handleDownloadFailList, isDownloading: isDownloadingFailList } =
    useDownloadBulkFailList('옵션일정_접수대상자_업로드실패내역.xlsx')
  const [bulkUploadResult, setBulkUploadResult] = useState<BulkUploadResultSummary | null>(null)

  useEffect(() => {
    if (!open) setBulkUploadResult(null)
  }, [open])

  const targetMgmt = useOptionScheduleTargetManagement({
    optionScheduleNo,
    open: open && !isStaging,
    onSuccess: () => {
      onOpenChange(false)
    },
  })

  const { uploadBulk, downloadTemplate, isUploadingExcel, isDownloadingTemplate } =
    useOptionSchedulePersonnelManagement({
      eventCode,
      optionScheduleCode,
      optionScheduleNo,
      onSuccess: () => {
        onOpenChange(false)
      },
    })

  // 모드(staging / tabs / noTabs)별 동작은 순수 resolver 로 분리 — 컴포넌트는 조립만(OCP)
  const behavior = resolveTargetModalBehavior({
    hasTabs,
    optionScheduleNo,
    staging,
    targetMgmt,
    uploadBulk,
    closeModal: () => onOpenChange(false),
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
    handleScheduleSelectionChange,
    handleAllHeaderSelectionChange,
    handleScheduleHeaderSelectionChange,
    handleMoveToSchedule,
    handleDeleteSelected,
    resetSelectionsAndFilters,
    resetPanelData,
  } = useParticipantDualPanel({
    allParticipants: behavior.participants,
    initialScheduleParticipants: behavior.initialSelected,
    // 등록(탭)·신규 스테이징 = 좌측 풀에서 이동한 참가자 제거(true)
    // 수정(noTabs) = 좌측 풀 = participants 직접, 우측만 재동기화(false)
    trackAvailable: behavior.trackAvailable,
  })

  const { map: officePositionMap } = useCodeList('OFFICE_POSITION')
  const { map: officeDutyMap } = useCodeList('OFFICE_DUTY')
  const columns = useMemo(
    () => makeOptionScheduleParticipantColumns(officePositionMap, officeDutyMap),
    [officePositionMap, officeDutyMap],
  )

  const alwaysDisabled = behavior.isLoading || behavior.isSaving || isUploadingExcel

  const isConfirmDisabled = ({
    tab,
    uploadedFile,
    uploadedFileError,
  }: {
    tab: RecipientTab
    uploadedFile: File | null
    uploadedFileError: string
  }) =>
    // tabs(기존 세트) 일괄등록만 eventCode 필수 — staging은 useStagingBulkUpload가 store eventCode 사용
    (!isStaging && tab === 'bulk' && !eventCode) ||
    behavior.isConfirmDisabled({ tab, scheduleParticipants, uploadedFile, uploadedFileError })

  const handleConfirm = async ({
    tab,
    uploadedFile,
  }: {
    tab: RecipientTab
    uploadedFile: File | null
  }) => {
    if (behavior.showTabs && tab === 'bulk' && uploadedFile) {
      if (isStaging && staging?.onConfirmBulk) {
        const outcome = await staging.onConfirmBulk(uploadedFile)
        if (outcome.failed) setBulkUploadResult(outcome.failed)
        return
      }
      if (!isStaging) {
        const outcome = await uploadBulk(uploadedFile)
        if (outcome.failed) setBulkUploadResult(outcome.failed)
        return
      }
    }
    await behavior.confirm({ tab, scheduleParticipants, uploadedFile, uploadedFileError: '' })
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
      showTabs={behavior.showTabs}
      cancelText="취소"
      confirmText={confirmText}
      alwaysDisabled={alwaysDisabled}
      isConfirmDisabled={isConfirmDisabled}
      onConfirm={handleConfirm}
      onReset={handleReset}
      onDownloadTemplate={downloadTemplate}
      isDownloadingTemplate={isDownloadingTemplate}
    >
      <ParticipantDualPanelSection
        showHeader
        headerItems={headerItems}
        singleTable={false}
        leftTableTitle="전체 참가자 목록"
        rightTableTitle="접수 대상자 목록"
        filteredAllParticipants={filteredAllParticipants}
        allSearchName={allSearchName}
        onAllSearchNameChange={setAllSearchName}
        allDepartment={allDepartment}
        onAllDepartmentChange={setAllDepartment}
        departmentOptions={departmentOptions}
        columns={columns}
        leftTableSelectable
        allSelectedIds={allSelectedIds}
        disabledKeys={registeredKeys}
        onAllSelectionChange={handleAllSelectionChange}
        onAllHeaderSelectionChange={handleAllHeaderSelectionChange}
        onMoveToSchedule={handleMoveToSchedule}
        rightTableSelectable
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
      title="옵션일정 접수 대상자 일괄 등록 결과"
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
OptionScheduleTargetModal.displayName = 'OptionScheduleTargetModal'
