import { useCallback, useEffect, useRef, useState } from 'react'

import type { RecipientTab, TargetModalConfirmCtx } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetModes'
import { ExcelUploadField } from '@/shared/components/excel-upload-field'
import { validateXlsxFile } from '@/shared/lib/validateXlsxFile'
import { Popup } from '@/shared/ui/popup'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

export interface ParticipantDualPanelModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** 개별/일괄 탭 노출 여부 */
  showTabs: boolean
  cancelText: string
  confirmText: string
  /**
   * 항상 true인 공통 비활성 조건 (isLoading·isSaving·isUploadingExcel 등).
   * 탭/파일 의존 조건은 `isConfirmDisabled` 콜백으로 분리.
   */
  alwaysDisabled: boolean
  /**
   * 탭·파일 상태 의존 비활성 조건 — 공통 셸이 런타임 ctx를 넘겨 호출.
   * 소비처(PersonnelManagementModal·OptionScheduleTargetModal)가 구현.
   */
  isConfirmDisabled: (ctx: Pick<TargetModalConfirmCtx, 'tab' | 'uploadedFile' | 'uploadedFileError'>) => boolean
  /** 현재 탭·파일 정보를 참조해 외부에서 confirm 처리 */
  onConfirm: (ctx: Pick<TargetModalConfirmCtx, 'tab' | 'uploadedFile'>) => void | Promise<void>
  /** 모달 닫힘 시 추가 정리 콜백 (파일·탭 리셋은 공통 셸이 처리) */
  onCancel?: () => void
  /** 닫힘 시 외부 상태 리셋 콜백 (선택·필터·패널 데이터 등) */
  onReset?: () => void
  /** 일괄 탭 ExcelUploadField — 템플릿 다운로드 */
  onDownloadTemplate?: () => void
  isDownloadingTemplate?: boolean
  /** 개별 탭(또는 탭 없음) 콘텐츠 — ParticipantDualPanelSection */
  children: React.ReactNode
}

/**
 * 참가자 이중패널 모달 공통 셸.
 *
 * - 탭 상태(개별/일괄), 파일 상태, 닫힘 시 리셋 effect 캡슐화
 * - bulk 탭 ExcelUploadField + 안내 문구 내장
 * - `children`에 ParticipantDualPanelSection(개별 탭 콘텐츠)을 주입
 * - confirm/confirmDisabled 로직은 소비처(PersonnelManagementModal·OptionScheduleTargetModal)가 결정
 *
 * schedule sub-domain root implicit shared — 해당 도메인의 여러 서브피처가 import 가능
 */
export const ParticipantDualPanelModal = ({
  open,
  onOpenChange,
  title,
  showTabs,
  cancelText,
  confirmText,
  alwaysDisabled,
  isConfirmDisabled,
  onConfirm,
  onCancel,
  onReset,
  onDownloadTemplate,
  isDownloadingTemplate = false,
  children,
}: ParticipantDualPanelModalProps) => {
  const [tab, setTab] = useState<RecipientTab>('individual')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadedFileError, setUploadedFileError] = useState('')

  // 닫힘 시 외부 리셋은 최신 onReset 을 ref 로 호출 — effect 는 open 전이에만 반응.
  // onReset 을 deps 에 넣으면(소비처 handleReset 이 비memo) 매 렌더 재실행 → setState 무한루프.
  const onResetRef = useRef(onReset)
  onResetRef.current = onReset

  useEffect(() => {
    if (!open) {
      setTab('individual')
      setUploadedFile(null)
      setUploadedFileError('')
      onResetRef.current?.()
    }
  }, [open])

  const handleFilesChange = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      setUploadedFile(null)
      setUploadedFileError('')
      return
    }
    setUploadedFile(file)
    setUploadedFileError(validateXlsxFile(file) ?? '')
  }, [])

  const handleConfirm = useCallback(async () => {
    await onConfirm({ tab, uploadedFile })
  }, [onConfirm, tab, uploadedFile])

  const handleCancel = useCallback(() => {
    setUploadedFile(null)
    setUploadedFileError('')
    onCancel?.()
  }, [onCancel])

  const confirmDisabled =
    alwaysDisabled || isConfirmDisabled({ tab, uploadedFile, uploadedFileError })

  const bulkTabContent = (
    <div className="space-y-6">
      <ExcelUploadField
        onDownloadTemplate={onDownloadTemplate ?? (() => undefined)}
        isDownloadingTemplate={isDownloadingTemplate}
        onFilesChange={handleFilesChange}
        error={Boolean(uploadedFileError)}
        errorMessage={uploadedFileError || undefined}
        headerClassName="flex items-center gap-4"
      >
        <div className="space-y-2 text-body-5 text-gray-2">
          <p>• 참가자 정보를 엑셀 파일(.xlsx)로 업로드해 주세요.</p>
          <p>• 엑셀 양식은 제공된 템플릿을 반드시 사용해야 합니다.</p>
          <p>• 최대 5,000명까지 한 번에 업로드 가능합니다.</p>
        </div>
      </ExcelUploadField>
    </div>
  )

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="lg"
      cancelText={cancelText}
      confirmText={confirmText}
      confirmDisabled={confirmDisabled}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    >
      <div className="mr-3 flex h-full flex-col pb-4">
        {showTabs ? (
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as RecipientTab)}
            className="flex w-full flex-col"
          >
            <TabsList className="h-12 justify-stretch rounded-none border-0 border-b border-input bg-transparent p-0">
              <TabsTrigger
                value="individual"
                className="text-body-1 data-[state=inactive]:font-medium data-[state=inactive]:text-gray-3 data-[state=active]:font-semibold"
              >
                개별등록
              </TabsTrigger>
              <TabsTrigger
                value="bulk"
                className="text-body-1 data-[state=inactive]:font-medium data-[state=inactive]:text-gray-3 data-[state=active]:font-semibold"
              >
                일괄등록
              </TabsTrigger>
            </TabsList>

            <TabsContent value="individual" className="mt-10 space-y-0">
              {children}
            </TabsContent>

            <TabsContent value="bulk" className="mt-10">
              {bulkTabContent}
            </TabsContent>
          </Tabs>
        ) : (
          children
        )}
      </div>
    </Popup>
  )
}
ParticipantDualPanelModal.displayName = 'ParticipantDualPanelModal'
