/**
 * 구성원 일괄초대 파일 처리 훅
 */
import { type BulkInviteUploadResponse, downloadInviteTemplate, uploadBulkInvite } from '@repo/api/user-file'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { invalidateGroupQueries } from '@/features/company/group/queryKeys'
import { useIsServiceOperator } from '@/features/company/group/useIsServiceOperator'
import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

/**
 * @param targetClientNo - 대상 회사 clientNo (선택한 조직의 소속 회사). OWNER(O) cross-client 시에만 API 전송
 */
export const useInviteMemberFile = (targetClientNo: number | undefined) => {
  const queryClient = useQueryClient()
  const isOwner = useIsServiceOperator()
  /** server-docs: targetClientNo는 OWNER만 cross-client. 비-OWNER는 미전송(토큰 회사 강제). */
  const effectiveTargetClientNo = isOwner ? targetClientNo : undefined

  /** 양식 다운로드 뮤테이션 */
  const downloadMutation = useExcelDownload({
    mutationFn: () => downloadInviteTemplate(effectiveTargetClientNo),
    buildFilename: () => '구성원_일괄초대_양식.xlsx',
  })

  /** 일괄 초대 업로드 뮤테이션 */
  const uploadMutation = useMutation({
    meta: { silent: true },
    mutationFn: ({ file, clientNo }: { file: File; clientNo: number | undefined }) =>
      uploadBulkInvite(file, clientNo),
  })

  /**
   * 일괄초대 양식 xlsx를 브라우저로 다운로드한다.
   * Blob URL을 임시 앵커로 다운로드한 뒤 즉시 revoke하여 메모리 누수를 방지한다.
   */
  const handleDownloadTemplate = () => { downloadMutation.mutate(undefined) }

  /**
   * 파일 1개 업로드 실행 (일괄초대 탭의 `초대` 버튼에서 사용).
   * 성공 시 결과 데이터를 반환하여 결과 팝업에서 활용한다.
   */
  const uploadBulkInviteFile = async (file: File): Promise<BulkInviteUploadResponse | null> => {
    try {
      const result = await uploadMutation.mutateAsync({ file, clientNo: effectiveTargetClientNo })
      await invalidateGroupQueries(queryClient)
      return result
    } catch {

      return null
    }
  }

  return {
    handleDownloadTemplate,
    /** 양식 다운로드 진행 중 (버튼 비활성화 용도) */
    isDownloadingTemplate: downloadMutation.isPending,
    uploadBulkInviteFile,
    /** 업로드 진행 중 (FileUpload 비활성화 용도) */
    isUploadingBulkInvite: uploadMutation.isPending,
  }
}
