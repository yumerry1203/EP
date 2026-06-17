import { useConfirmDialog } from '@/shared/hooks/useConfirmDialog'

export type AutoRoomAssignmentConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 예 — 자동 배정 API 실행 */
  onConfirm: () => void | Promise<void>
}

/**
 * 자동 배정 전 확인 — 기획안 문구·버튼 배치(예 좌 / 아니요 우)
 */
export const useAutoRoomAssignmentConfirmDialog = (
  props: AutoRoomAssignmentConfirmDialogProps,
) => {
  useConfirmDialog({
    ...props,
    title: '자동 배정을 시작할까요?',
    description:
      "업로드 된 객실 정보를 기준으로\n행사 참가자를 자동으로 배정합니다. (성별 → 같은 조직 순)\n자동배정 후 배정 상태는 '임시배정'으로 자동 반영됩니다.",
  })
}
