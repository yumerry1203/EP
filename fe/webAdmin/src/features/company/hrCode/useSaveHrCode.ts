import { type HrCodeItemDto, insertInitBulkHrCodeList } from '@repo/api/hr-code'
import { refresh as refreshCommonCodes } from '@repo/common-code'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { HRCODE_QUERY_KEY_PREFIX } from '@/entities/company/hrCode/useHrCodeList'
import { type SortableItem } from '@/shared/components/sortable-list'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { isNewHrCodeId } from './hrCodeItemId'

/**
 * 직급/직책 목록 통합 저장 — insertInitBulkHrCodeList
 * 기존 항목은 codeId + codeName, 신규 추가 항목은 codeName 만 전달한다
 * (신규는 codeId 생략 → 서버가 신규 INSERT. server-docs hrCodeController codeId diff 알고리즘).
 *
 * 저장 성공 후 공통코드(officePstn/officeDuty) 스토어를 서버에서 재조회(refresh)한다.
 * 신규 항목의 실제 codeId(서버 발급 UUID)는 저장 응답에 없어 클라이언트가 알 수 없으므로
 * 낙관적 재구성(setCodeType) 대신 서버 기준 재조회로 셀렉트박스·그리드가 정확한 codeId 를 갖게 함.
 *
 * COMPONENT-GUIDE Rule 1-5: 에러/성공 알림은 model 훅에서 처리
 */

const toHrCodeItems = (items: SortableItem[]): HrCodeItemDto[] =>
  items
    .filter((x) => x.value.length > 0)
    .map((x) => (isNewHrCodeId(x.id) ? { codeName: x.value } : { codeId: x.id, codeName: x.value }))

export const useSaveHrCode = (effectiveClientNo: number | undefined) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async (payload: { positions: SortableItem[]; titles: SortableItem[] }) => {
      if (effectiveClientNo == null) return Promise.reject(new Error('조직을 선택해 주세요.'))
      await insertInitBulkHrCodeList({
        positionList: toHrCodeItems(payload.positions),
        dutyList: toHrCodeItems(payload.titles),
      })
    },
    onSuccess: () => {
      // 공통코드 스토어를 서버 기준으로 재조회 — 신규 항목의 서버 발급 codeId 까지 정확히 반영
      void refreshCommonCodes()
      queryClient.invalidateQueries({ queryKey: HRCODE_QUERY_KEY_PREFIX })
    },
  })

  const { mutateAsync } = mutation

  const doSave = useCallback(
    async (positions: SortableItem[], titles: SortableItem[]) => {
      try {
        await mutateAsync({ positions, titles })
        await alert.success(MSG.hrCode.saved)
      } catch {
        // 에러 alert 는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [mutateAsync, alert]
  )

  /**
   * 취소 핸들러 — COMPONENT-GUIDE Rule 1-5: 확인 다이얼로그 로직은 model 훅에서 담당
   * isDirty: UI 편집 상태 (변경 여부)
   * onReset: UI 상태 초기화 콜백
   */
  const handleCancel = useCallback(
    async (params: { isDirty: boolean; onReset: () => void }) => {
      if (!params.isDirty) return
      const confirmed = await alert.confirm({
        title: '',
        description: MSG.hrCode.discardConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (confirmed) params.onReset()
    },
    [alert]
  )

  return { doSave, handleCancel, isPending: mutation.isPending }
}
