import {
  downloadExcelOrgnzList,
  downloadOrgnzTemplate,
  type OrgnzExcelUploadResponse,
  uploadOrgnzExcel,
} from '@repo/api/orgnz'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Dispatch, type SetStateAction, useCallback, useState } from 'react'

import { GROUP_LIST_QUERY_KEY } from '@/entities/company/group/useGroupList'
import { invalidateOrgnzQueries } from '@/features/company/orgnz/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'
import { useExcelDownload } from '@/shared/hooks/useExcelDownload'
import { MSG } from '@/shared/messages/ko'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

import type { OrgnzModalType } from '../types'

const mapOrgnzUploadResponse = (res: OrgnzExcelUploadResponse): BulkUploadResultSummary => ({
  successCount: res.successCount,
  failCount: res.failCount,
  rows: (res.failRowList ?? []).map((item) => ({
    sheetName: item.sheetName,
    rowNumber: item.rowNumber,
    columnName: item.columnName,
    inputValue: item.inputValue,
    failReason: item.failReason,
  })),
  failListKey: res.redisKey ?? undefined,
})

interface UseOrgnzExcelParams {
  setOpenModal: Dispatch<SetStateAction<OrgnzModalType | null>>
  /** 대상 회사 clientNo (OWNER=선택한 회사, 그 외=본인 회사) */
  targetClientNo: number | undefined
}

export const useOrgnzExcel = ({ setOpenModal, targetClientNo }: UseOrgnzExcelParams) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadResult, setUploadResult] = useState<BulkUploadResultSummary | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)

  const uploadExcelMutation = useMutation({
    mutationFn: ({ file, clientNo }: { file: File; clientNo: number }) =>
      uploadOrgnzExcel(file, clientNo),
  })

  const { handleDownload: downloadFailList, isDownloading: isDownloadingFailListExcel } =
    useDownloadBulkFailList('조직_일괄등록_실패내역.xlsx')

  const downloadTemplateMutation = useExcelDownload({
    mutationFn: () => downloadOrgnzTemplate(),
    buildFilename: () => '조직_일괄등록_양식.xlsx',
  })

  const excelDownloadMutation = useExcelDownload({
    mutationFn: (clientNo: number | undefined) => downloadExcelOrgnzList(clientNo),
    buildFilename: () => '조직목록.xlsx',
  })

  const handleUpload = useCallback(async () => {
    if (!uploadedFile || targetClientNo == null) return
    setOpenModal('progress')
    setUploadProgress(30)
    try {
      const data = await uploadExcelMutation.mutateAsync({
        file: uploadedFile,
        clientNo: targetClientNo,
      })
      const mapped = mapOrgnzUploadResponse(data)
      setUploadResult(mapped)
      setUploadedFile(null)
      setUploadProgress(100)

      await invalidateOrgnzQueries(queryClient)
      await queryClient.invalidateQueries({
        queryKey: GROUP_LIST_QUERY_KEY,
        refetchType: 'all',
      })

      if (mapped.failCount === 0) {
        setOpenModal(null)
        await alert.success(MSG.orgnz.excelRegistered(mapped.successCount))
        setUploadProgress(0)
        setUploadResult(null)
      } else {
        setOpenModal('result')
      }
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      setOpenModal('upload')
    }
  }, [uploadedFile, targetClientNo, uploadExcelMutation, queryClient, setOpenModal, alert])

  const handleProgressCancel = useCallback(() => {
    setOpenModal('upload')
    setUploadProgress(0)
  }, [setOpenModal])

  const handleResultClose = useCallback(() => {
    setOpenModal(null)
    setUploadedFile(null)
    setUploadResult(null)
    setUploadProgress(0)
  }, [setOpenModal])

  const handleExcelDownload = useCallback(() => {
    // targetClientNo == null 이면 서버가 JWT 컨텍스트(본인 회사) 기준으로 다운로드 — API 계약상 허용
    excelDownloadMutation.mutate(targetClientNo)
  }, [excelDownloadMutation, targetClientNo])

  const handleDownloadOrgnzTemplate = useCallback(() => {
    downloadTemplateMutation.mutate(undefined)
  }, [downloadTemplateMutation])

  const handleDownloadFailList = useCallback(() => {
    const key = uploadResult?.failListKey
    if (!key) return
    downloadFailList(key)
  }, [uploadResult?.failListKey, downloadFailList])

  return {
    uploadedFile,
    uploadResult,
    uploadProgress,
    setUploadedFile,
    handleUpload,
    handleProgressCancel,
    handleResultClose,
    handleExcelDownload,
    isDownloadingExcel: excelDownloadMutation.isPending,
    handleDownloadOrgnzTemplate,
    isDownloadingOrgnzTemplate: downloadTemplateMutation.isPending,
    handleDownloadFailList,
    isDownloadingFailListExcel,
    isUploadingExcel: uploadExcelMutation.isPending,
  }
}
