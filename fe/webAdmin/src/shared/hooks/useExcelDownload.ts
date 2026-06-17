import { useMutation } from '@tanstack/react-query'

import { useAlert } from '@/shared/hooks/useAlert'
import { downloadBlob } from '@/shared/lib/downloadBlob'

type UseExcelDownloadParams<TVars> = {
  mutationFn: (vars: TVars) => Promise<Blob>
  buildFilename: (vars: TVars) => string
  successMessage?: string
}

/** Blob 다운로드 뮤테이션 표준 훅. `onError`를 노출하지 않아 전역 MutationCache.onError 위임이 타입 레벨에서 강제된다. 상세: webAdmin/CLAUDE.md §파일 다운로드 */
export const useExcelDownload = <TVars = void>({
  mutationFn,
  buildFilename,
  successMessage,
}: UseExcelDownloadParams<TVars>) => {
  const { alert } = useAlert()
  return useMutation<Blob, Error, TVars>({
    mutationFn,
    onSuccess: async (blob, vars) => {
      downloadBlob(blob, buildFilename(vars))
      if (successMessage) await alert.success(successMessage)
    },
  })
}
