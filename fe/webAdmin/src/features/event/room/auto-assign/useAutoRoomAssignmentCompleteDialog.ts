import { useSuccessDialog } from '@/shared/hooks/useSuccessDialog'

export type AutoRoomAssignmentCompleteDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * 자동 배정 성공 후 안내 — 임시배정·배정 확정 필요 문구
 */
export const useAutoRoomAssignmentCompleteDialog = (
  props: AutoRoomAssignmentCompleteDialogProps,
) => {
  useSuccessDialog({
    ...props,
    message: '배정 내용을 확인한 후 [배정확정]을 진행해주셔야\n참가자에게 정보가 공유됩니다.',
    title: '자동 배정이 완료되었습니다.\n(임시 배정 상태로 반영)',
    variant: 'info',
  })
}
