import { Popup } from '@/shared/ui/popup'
import { Progress } from '@/shared/ui/progress'
export interface OrgnzProgressModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  progress: number
  onCancel: () => void
}

export const OrgnzProgressModal = ({
  open,
  onOpenChange,
  progress,
  onCancel,
}: OrgnzProgressModalProps) => (
  <Popup
    open={open}
    onOpenChange={onOpenChange}
    title="조직을 등록 중입니다."
    cancelText="등록 취소"
    hideConfirm
    size="sm"
    onCancel={onCancel}
  >
    <div className="flex flex-col items-center">
      <img src="/images/common/icon_upload_user.svg" alt="업로드 중" className="mb-8 h-64 w-64" />
      <Progress value={progress} aria-label="조직 업로드 진행률" />
      <div className="mb-16 mt-24 text-body-2 text-gray-3">
        등록 수가 많을 경우 시간이 다소 소요될 수 있습니다.
      </div>
    </div>
  </Popup>
)

OrgnzProgressModal.displayName = 'OrgnzProgressModal'
