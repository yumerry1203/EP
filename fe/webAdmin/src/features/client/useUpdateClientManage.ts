import { updateClient, type UpdateClientRequest } from '@repo/api/client-manage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { clientKeys } from '@/features/client/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { formatPhone } from '@/shared/lib/format'
import { type CompanyFormData } from '@/shared/lib/validation/company'
import { MSG } from '@/shared/messages/ko'

export const toUpdateClientRequest = (
  formData: CompanyFormData,
  clientNo: number,
  clientStartDate: string,
  bizRegNo: string
): UpdateClientRequest => ({
  clientNo,
  bizRegNo,
  clientName: formData.clientName,
  clientNameEnglish: formData.clientNameEnglish,
  representativeName: formData.representativeName.trim(),
  clientStartDate,
  representativeTelephoneNumber: formatPhone.unformat(formData.repTelNo),
  zipCode: formData.zipCode ?? '',
  address: formData.addr,
  addressDetail: formData.addrDetail,
})

export const useUpdateClientManage = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const mutation = useMutation({ mutationFn: updateClient })
  const { mutateAsync } = mutation

  const updateClientManage = useCallback(
    async (data: Parameters<typeof updateClient>[0]): Promise<boolean> => {
      try {
        await mutateAsync(data)
        await alert.success(MSG.client.updated)
        void queryClient.invalidateQueries({ queryKey: clientKeys.all })
        return true
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
        return false
      }
    },
    [mutateAsync, alert, queryClient]
  )

  return { ...mutation, updateClientManage }
}
