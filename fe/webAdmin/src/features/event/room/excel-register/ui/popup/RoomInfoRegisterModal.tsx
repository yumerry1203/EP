import { Info } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { mapRoomExcelUploadResult } from '@/features/event/room/excel-register/mapRoomExcelUploadResult'
import { useDownloadEventRoomTemplate } from '@/features/event/room/excel-register/useDownloadEventRoomTemplate'
import { useEventRoomExcelRegister } from '@/features/event/room/excel-register/useEventRoomExcelRegister'
import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { ExcelUploadField } from '@/shared/components/excel-upload-field'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'
import { validateXlsxFile } from '@/shared/lib/validateXlsxFile'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Dialog, DialogContent, DialogTitle } from '@/shared/ui/dialog'
import { Popup } from '@/shared/ui/popup'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

export interface RoomInfoRegisterModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventCode: string | null
  targetEventRoomStayNo: number | null
}

export const RoomInfoRegisterModal = ({
  open,
  onOpenChange,
  eventCode,
  targetEventRoomStayNo,
}: RoomInfoRegisterModalProps) => {
  const { handleDownloadTemplate, isDownloadingTemplate } = useDownloadEventRoomTemplate()
  const { registerExcel, isPending: isRegistering } = useEventRoomExcelRegister(eventCode)
  const { handleDownload: handleDownloadFailList, isDownloading: isDownloadingFailList } =
    useDownloadBulkFailList('객실_등록_실패내역.xlsx')
  const [bulkFile, setBulkFile] = useState<File | null>(null)
  const [bulkFileError, setBulkFileError] = useState('')
  const [applyToAllStays, setApplyToAllStays] = useState(false)
  const [completeModalOpen, setCompleteModalOpen] = useState(false)
  const [uploadResult, setUploadResult] = useState<BulkUploadResultSummary | null>(null)
  const [resultPopupOpen, setResultPopupOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setBulkFile(null)
    setBulkFileError('')
    setApplyToAllStays(false)
    setCompleteModalOpen(false)
    setUploadResult(null)
    setResultPopupOpen(false)
  }, [open])

  const handleFilesChange = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      setBulkFile(null)
      setBulkFileError('')
      return
    }
    setBulkFile(file)
    setBulkFileError(validateXlsxFile(file) ?? '')
  }, [])

  const handleConfirm = useCallback(async () => {
    if (targetEventRoomStayNo == null || !bulkFile || bulkFileError) return
    try {
      const { uploadResult } = await registerExcel({
        file: bulkFile,
        eventRoomStayNo: targetEventRoomStayNo,
        applyToAllStays,
      })
      onOpenChange(false)
      if (uploadResult.failCount === 0) {
        setCompleteModalOpen(true)
      } else {
        setUploadResult(mapRoomExcelUploadResult(uploadResult))
        setResultPopupOpen(true)
      }
    } catch {
      // 실패 알림은 useEventRoomExcelRegister mutation onError에서 처리
    }
  }, [
    applyToAllStays,
    bulkFile,
    bulkFileError,
    onOpenChange,
    registerExcel,
    targetEventRoomStayNo,
  ])

  return (
    <>
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="객실 정보 등록"
      size="sm"
      cancelText="취소"
      confirmText="등록"
      onConfirm={handleConfirm}
      confirmDisabled={
        targetEventRoomStayNo == null ||
        !bulkFile ||
        Boolean(bulkFileError) ||
        isRegistering
      }
    >
      <div className="pb-2">
        <ExcelUploadField
          onDownloadTemplate={handleDownloadTemplate}
          isDownloadingTemplate={isDownloadingTemplate}
          onFilesChange={handleFilesChange}
          error={bulkFileError.length > 0}
          errorMessage={bulkFileError || undefined}
          uploadClassName="space-y-2 pb-6"
        >
          <div className="space-y-2 text-body-5 text-gray-2 pb-6">
            <p>• 객실 정보를 엑셀 파일(.xlsx)로 업로드해 주세요.</p>
            <p>• 엑셀 양식은 제공된 템플릿을 반드시 사용해야 합니다.</p>
            <p>• 최대 5,000건까지 한 번에 업로드 가능합니다.</p>
          </div>
        </ExcelUploadField>
        <div className="flex items-start gap-2">
          <Checkbox
            id="room-apply-all-schedules"
            className="mt-0.5"
            checked={applyToAllStays}
            onCheckedChange={(v) => setApplyToAllStays(v === true)}
          />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            <label htmlFor="room-apply-all-schedules" className="cursor-pointer text-body-4">
              모든 일정에 이 객실 정보 동일하게 적용하기
            </label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="inline-flex shrink-0 text-primary"
                  aria-label="모든 일정 동일 적용 안내"
                >
                  <Info className="size-[18px]" aria-hidden />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-[min(360px,calc(100vw-2rem))] text-left">
                <p className="mb-2 text-body-4 font-semibold text-background">알아두세요!</p>
                <ul className="list-disc space-y-1 pl-4 text-body-5 text-background">
                  <li>
                    &apos;모든 일정 동일 적용&apos; 시 객실 정보만 복사되며, 배정 인원은 일정별로 각각 설정해야 합니다.
                  </li>
                  <li>
                    인원 배정까지 한 번에 끝내고 싶다면, 한 일정의 배정을 마친 뒤 특정 일정에서 [불러오기] 기능을 이용해
                    보세요.
                  </li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </Popup>
    {/* 전체 행 성공 시 문구 + primary-gradient 확인 버튼만 표시 */}
    <Dialog open={completeModalOpen} onOpenChange={setCompleteModalOpen}>
      <DialogContent className="max-w-[400px] gap-8 rounded-xl border-0 p-8 shadow-lg">
        <DialogTitle className="sr-only">객실 정보 등록 완료</DialogTitle>
        <p className="text-center text-body-2 text-foreground">객실 정보 등록이 완료되었습니다.</p>
        <div className="flex justify-center">
          <Button
            type="button"
            variant="default"
            size="lg"
            className="min-w-[206px]"
            onClick={() => setCompleteModalOpen(false)}
          >
            확인
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    <BulkUploadResultPopup
      open={resultPopupOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setResultPopupOpen(false)
          setUploadResult(null)
        }
      }}
      result={uploadResult ?? { successCount: 0, failCount: 0, rows: [] }}
      title="객실 정보 등록 결과"
      onDownload={
        uploadResult?.failListKey
          ? () => handleDownloadFailList(uploadResult.failListKey!)
          : undefined
      }
      isDownloading={isDownloadingFailList}
    />
    </>
  )
}

RoomInfoRegisterModal.displayName = 'RoomInfoRegisterModal'
