import { useConfirmDialog } from '@/shared/hooks/useConfirmDialog'

export type ConfirmRoomAssignmentConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
}

export const useConfirmRoomAssignmentConfirmDialog = (
  props: ConfirmRoomAssignmentConfirmDialogProps,
) => {
  useConfirmDialog({
    ...props,
    title: '배정을 확정하시겠습니까?',
    description:
      "'임시 배정' 상태인 모든 인원의\n배정 상태를 '배정완료'로 확정합니다.\n확정 후에는 참가자 앱에 배정 정보가 노출됩니다.",
  })
}
