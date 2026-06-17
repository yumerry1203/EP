import { uploadExcelEventParticipantInvite } from '@repo/api/event-participant'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateMemberQueriesForEvent } from '@/features/event/member/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

/** 일괄 초대 업로드 결과 */
export interface BulkInviteOutcome {
  /** true 면 초대 모달을 닫아도 됨 (전체 성공). false 면 초대 모달 유지 (부분 실패·에러) */
  completed: boolean
  /** 1건 이상 실패 시 결과 모달 노출용 summary */
  failed?: BulkUploadResultSummary
}

export const useEventParticipantBulkInvite = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const { mutateAsync, isPending } = useMutation({
    meta: { silent: true },
    mutationFn: ({
      file,
      eventCode,
      inviteDeadlineDate,
    }: {
      file: File
      eventCode: string
      inviteDeadlineDate: string
    }) => uploadExcelEventParticipantInvite(file, eventCode, inviteDeadlineDate),
  })

  /**
   * 일괄 초대 업로드.
   * - 전체 성공: alert.success → `{ completed: true }` (초대 모달 닫기)
   * - 1건 이상 실패: `{ completed: false, failed }` (초대 모달 유지 + 결과 모달 표시 — 사용자 재시도 가능)
   * - 네트워크/서버 에러: `{ completed: false }` (초대 모달 유지 — 사용자 재시도. 에러 alert 는 전역 핸들러)
   */
  const uploadBulkInvite = useCallback(
    async (params: {
      file: File
      eventCode: string
      inviteDeadlineDate: string
    }): Promise<BulkInviteOutcome> => {
      try {
        const result = await mutateAsync(params)
        await invalidateMemberQueriesForEvent(queryClient, params.eventCode)
        if (result.success) {
          await alert.success(MSG.member.participantBulkInvited(result.successCount))
          return { completed: true }
        }
        return {
          completed: false,
          failed: {
            successCount: result.successCount,
            failCount: result.failCount,
            rows: (result.failRowList ?? []).map((row) => ({
              sheetName: row.sheetName,
              rowNumber: row.rowNumber,
              columnName: row.columnName,
              inputValue: row.inputValue,
              failReason: row.failReason,
            })),
            failListKey: result.redisKey,
          },
        }
      } catch {
        return { completed: false }
      }
    },
    [alert, mutateAsync, queryClient]
  )

  return {
    uploadBulkInvite,
    isUploadingBulkInvite: isPending,
  }
}
