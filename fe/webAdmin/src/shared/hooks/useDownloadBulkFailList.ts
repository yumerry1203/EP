import { downloadExcelUploadFailList } from '@repo/api/common-file'

import { useExcelDownload } from './useExcelDownload'

export const useDownloadBulkFailList = (fileName: string) => {
  const { mutate, isPending } = useExcelDownload<string>({
    mutationFn: (key) => downloadExcelUploadFailList(key),
    buildFilename: () => fileName,
  })
  return { handleDownload: (key: string) => mutate(key), isDownloading: isPending }
}
