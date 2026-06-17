import { getVerifyBizAuth as verifyBizAuthApi } from '@repo/api/signup'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

/**
 * 사업자 진위확인 Hook
 * COMPONENT-GUIDE: try/catch wrapper + useMutation. 비즈 에러 alert는 MutationCache.onError 전역 핸들러.
 */
export const useVerifyBizAuth = () => {
  const mutation = useMutation({
    mutationFn: ({
      bizRegNo,
      representativeName,
      bizStartDate,
      clientNameEnglish,
    }: {
      bizRegNo: string
      representativeName: string
      bizStartDate: string
      clientNameEnglish: string
    }) => verifyBizAuthApi(bizRegNo, representativeName, bizStartDate, clientNameEnglish),
  })

  const { mutateAsync } = mutation

  const verifyBiz = useCallback(
    async (
      bizRegNo: string,
      repName: string,
      startDate: string,
      clientNameEnglish: string
    ): Promise<string | null> => {
      try {
        const { bizAuthKey } = await mutateAsync({
          bizRegNo,
          representativeName: repName,
          bizStartDate: startDate,
          clientNameEnglish,
        })
        return bizAuthKey
      } catch {
        // 에러 alert: MutationCache.onError 전역 핸들러
        return null
      }
    },
    [mutateAsync]
  )

  return { verifyBiz }
}
