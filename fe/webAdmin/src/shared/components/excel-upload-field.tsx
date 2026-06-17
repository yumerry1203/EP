import { type ReactNode } from 'react'

import { FileUpload } from '@/shared/components/file-upload'
import { Button } from '@/shared/ui/button'

interface ExcelUploadFieldProps {
  /** 양식 다운로드 버튼 클릭 */
  onDownloadTemplate: () => void
  isDownloadingTemplate?: boolean
  /** 파일 선택 변경 */
  onFilesChange: (files: File[]) => void
  /** accept 확장자 (기본 '.xlsx') */
  accept?: string
  multiple?: boolean
  /** FileUpload error 스타일 */
  error?: boolean
  /** 있으면 업로드 영역 아래 빨간 에러 문구 표시 */
  errorMessage?: string
  /** 라벨 노드 (기본 "엑셀 파일 업로드") */
  label?: ReactNode
  /** 라벨+다운로드 버튼 행 className — 모달별 레이아웃 보존 */
  headerClassName?: string
  /** 업로드 영역 wrapper className — 모달별 레이아웃 보존 */
  uploadClassName?: string
  /** 안내문 슬롯 (모달마다 상이) */
  children?: ReactNode
}

/**
 * 엑셀 업로드 공통 필드 — 「양식 다운로드」 버튼 + FileUpload(.xlsx) + 에러 문구.
 * 구성원초대·조직업로드·객실등록·참가자초대·일정참가자(개별/옵션) 등 여러 모달이 공유한다.
 * 헤더/래퍼 레이아웃·accept·안내문은 모달마다 달라 props/children 으로 흡수 → 시각적 동일 유지.
 */
export const ExcelUploadField = ({
  onDownloadTemplate,
  isDownloadingTemplate = false,
  onFilesChange,
  accept = '.xlsx',
  multiple = false,
  error = false,
  errorMessage,
  label = <span className="text-body-1">엑셀 파일 업로드</span>,
  headerClassName = 'flex items-center justify-between',
  uploadClassName = 'space-y-3',
  children,
}: ExcelUploadFieldProps) => (
  <>
    <div className={uploadClassName}>
      <div className={headerClassName}>
        {label}
        <Button
          type="button"
          variant="border"
          size="sm"
          onClick={onDownloadTemplate}
          disabled={isDownloadingTemplate}
        >
          {isDownloadingTemplate ? '다운로드 중...' : '양식 다운로드'}
        </Button>
      </div>
      <FileUpload accept={accept} multiple={multiple} error={error} onFilesChange={onFilesChange} />
      {errorMessage ? <p className="text-body-5 text-danger">{errorMessage}</p> : null}
    </div>
    {children}
  </>
)
ExcelUploadField.displayName = 'ExcelUploadField'
