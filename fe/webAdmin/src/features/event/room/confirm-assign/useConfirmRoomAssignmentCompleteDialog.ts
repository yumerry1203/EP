import { useSuccessDialog } from '@/shared/hooks/useSuccessDialog'

export type ConfirmRoomAssignmentCompleteDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const useConfirmRoomAssignmentCompleteDialog = (
  props: ConfirmRoomAssignmentCompleteDialogProps,
) => {
  useSuccessDialog({
    ...props,
    message: '배정 확정이 완료되었습니다.',
  })
}
