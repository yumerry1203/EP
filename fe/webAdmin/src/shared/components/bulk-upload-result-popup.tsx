import { DataGrid, type DataGridColumn } from '@/shared/components/data-grid'
import type { BulkUploadFailRow, BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'
import { Button } from '@/shared/ui/button'
import { Popup } from '@/shared/ui/popup'

const FAIL_ROW_COLUMNS: DataGridColumn<BulkUploadFailRow>[] = [
  { field: 'sheetName', title: '시트명', width: 120, ellipsis: true },
  { field: 'rowNumber', title: '행번호', width: 80 },
  { field: 'columnName', title: '컬럼명', width: 120, ellipsis: true },
  { field: 'inputValue', title: '입력값', width: 200, ellipsis: true },
  {
    field: 'failReason',
    title: '실패사유',
    width: 280,
    cells: {
      data: (props) => (
        <div className="text-danger">{props.dataItem.failReason}</div>
      ),
    },
  },
]

interface BulkUploadResultPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  result: BulkUploadResultSummary
  /** 팝업 제목 (도메인별 지정) */
  title: string
  /** 실패 내역 다운로드 핸들러 — undefined 이면 버튼 미노출 */
  onDownload?: () => void
  isDownloading?: boolean
}

export const BulkUploadResultPopup = ({
  open,
  onOpenChange,
  result,
  title,
  onDownload,
  isDownloading = false,
}: BulkUploadResultPopupProps) => (
  <Popup
    open={open}
    onOpenChange={onOpenChange}
    title={title}
    size="md"
    confirmText="확인"
    hideCancel
    onConfirm={() => onOpenChange(false)}
  >
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <div className="flex items-center text-body-4 text-gray-3">
          성공 &nbsp;
          <span className="text-primary text-body-3">{result.successCount}</span>건
          <div className="w-px h-4 bg-input mx-4"></div>
          실패 &nbsp;
          <span className="text-danger text-body-3">{result.failCount}</span>건
        </div>
        {result.failCount > 0 && onDownload && (
          <Button
            variant="border"
            size="sm"
            disabled={isDownloading}
            onClick={onDownload}
          >
            {isDownloading ? '다운로드 중...' : '실패 내역 다운로드'}
          </Button>
        )}
      </div>
      {result.rows.length > 0 && (
        <DataGrid
          data={result.rows}
          columns={FAIL_ROW_COLUMNS}
          pageable={false}
          borderless
        />
      )}
    </div>
  </Popup>
)

BulkUploadResultPopup.displayName = 'BulkUploadResultPopup'
