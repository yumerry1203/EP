import { parseApiError } from '@repo/api'
import { type EmailInfo, getFindId } from '@repo/api/account'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
type FindIdRequest = { name: string; phoneNumber: string; authKey: string }

export type UseFindIdOptions = {
  onSuccess?: (emailInfoList: EmailInfo[]) => void
  onError?: (code?: number | string) => void
}

/**
 * 아이디 찾기 Hook (에러/성공 처리 훅에서, 특정 에러코드 시 onError 콜백)
 * COMPONENT-GUIDE: 제출·에러는 model 훅, UI는 findId(data)만 호출
 *
 * parseApiError 사용 이유: 에러 코드(code)로 UI 분기가 필요한 유일한 케이스
 * (예: 33005 = 이미 탈퇴한 계정 → UI에서 별도 안내)
 * 일반 에러는 getApiErrorMessage 사용, 에러 코드 분기 필요 시에만 parseApiError 허용
 */
export const useFindId = (options?: UseFindIdOptions) => {
  const { alert } = useAlert()
  const { onSuccess, onError } = options ?? {}

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: FindIdRequest) => getFindId(data.name, data.phoneNumber, data.authKey),
  })
  const { mutateAsync } = mutation

  const findId = useCallback(
    async (data: FindIdRequest) => {
      try {
        const response = await mutateAsync(data)
        const list = response.emailInfoList ?? []
        onSuccess?.(list)
      } catch (err: unknown) {
        const { code, message } = parseApiError(err)
        onError?.(code)
        if (message) await alert.error(message)
      }
    },
    [mutateAsync, onSuccess, onError, alert]
  )

  return { ...mutation, findId }
}
