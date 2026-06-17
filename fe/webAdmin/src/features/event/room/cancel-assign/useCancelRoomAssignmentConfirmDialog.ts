import { useConfirmDialog } from '@/shared/hooks/useConfirmDialog'

export type CancelRoomAssignmentConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
  isPending?: boolean
}

export const useCancelRoomAssignmentConfirmDialog = (
  props: CancelRoomAssignmentConfirmDialogProps,
) => {
  useConfirmDialog({
    ...props,
    title: '배정 취소를 진행하시겠습니까?',
    description:
      "선택한 인원 중 배정 상태가 '임시배정' 또는\n'배정완료'인 경우에만 배정이 취소됩니다.\n배정완료 상태에서 취소되는 행사 참가 인원에게는\n객실 정보 변경 안내 알림이 발송됩니다.",
    closeAfterConfirm: true,
  })
}
