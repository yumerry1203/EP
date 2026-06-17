import { X as XIcon } from 'lucide-react'
import { useCallback } from 'react'

import { FileUpload } from '@/shared/components/file-upload'
import { Button } from '@/shared/ui/button'
import { Popup } from '@/shared/ui/popup'
export interface OrgnzUploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uploadedFile: File | null
  onFileChange: (file: File | null) => void
  onUpload: () => void
  onCancel: () => void
  /** POST .../orgnz/file/downloadOrgnzTemplate */
  onDownloadTemplate: () => void
  isDownloadingTemplate?: boolean
}

const isExcelFile = (file: File) =>
  file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')

export const OrgnzUploadModal = ({
  open,
  onOpenChange,
  uploadedFile,
  onFileChange,
  onUpload,
  onCancel,
  onDownloadTemplate,
  isDownloadingTemplate = false,
}: OrgnzUploadModalProps) => {
  const handleFilesChange = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (f && !isExcelFile(f)) return
      onFileChange(f ?? null)
    },
    [onFileChange]
  )

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="조직 일괄 등록"
      cancelText="취소"
      confirmText="등록"
      confirmDisabled={!uploadedFile}
      size="sm"
      onConfirm={onUpload}
      onCancel={onCancel}
    >
      <div className="space-y-6 mb-4 mr-3">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-body-1">엑셀 파일 업로드</span>
            <Button
              type="button"
              variant="border"
              size="sm"
              className="text-foreground"
              disabled={isDownloadingTemplate}
              onClick={onDownloadTemplate}
            >
              {isDownloadingTemplate ? '다운로드 중...' : '양식 다운로드'}
            </Button>
          </div>

          {uploadedFile ? (
            <div className="flex items-center gap-2 h-[60px] border border-input rounded-lg px-5 py-4 bg-background">
              <img
                src="/images/common/icon_copy.svg"
                alt="파일"
                className="w-8 h-8 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="text-body-2">{uploadedFile.name}</div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onFileChange(null)
                }}
                className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-point-gray hover:bg-point-gray/80 transition-colors"
                aria-label="파일 제거"
                tabIndex={-1}
              >
                <XIcon className="w-4 h-4 text-white" />
              </button>
            </div>
          ) : (
            <FileUpload accept=".xlsx,.xls" onFilesChange={handleFilesChange} />
          )}
        </div>

        <div className="space-y-2 text-body-5">
          <ul className="space-y-2 list-none">
            <li className="flex gap-2">
              <span className="text-disabled-foreground2">•</span>
              <span className="text-gray-2">1회 업로드 시 최대 1,000개까지 한번에 등록 가능합니다.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-disabled-foreground2">•</span>
              <span className="text-gray-2">제공된 엑셀 양식 내 서식에 맞춰 내용을 작성 후 업로드 해주세요.</span>
            </li>
          </ul>
          <ul className="list-none">
            <li className="flex gap-2">
              <span className="text-disabled-foreground2">•</span>
              <span className="text-gray-2">작성 시 주의사항</span>
            </li>
            <ul className="pl-4 list-none text-gray-2">
              <li className="flex gap-2">
                <span>-</span>
                <span>조직 레벨(1~4)과 상하 관계(상위 조직코드)가 정확한지 확인해 주세요.</span>
              </li>
              <li className="flex gap-2">
                <span>-</span>
                <span>조직명은 공백 포함 최대 30자 이내로 작성해 주세요.</span>
              </li>
              <li className="flex gap-2">
                <span>-</span>
                <span>엑셀 내 상위 조직이 하위 조직보다 반드시 윗행에 위치해야 정상적으로 등록됩니다.</span>
              </li>
            </ul>
          </ul>
        </div>
      </div>
    </Popup>
  )
}

OrgnzUploadModal.displayName = 'OrgnzUploadModal'
