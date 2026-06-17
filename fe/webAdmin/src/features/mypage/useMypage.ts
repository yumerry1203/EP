import {
  getMyInfo,
  updateChangePassword,
  updateProfile as updateProfileApi,
} from '@repo/api/mypage'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { MY_INFO_QUERY_KEY } from './queryKeys'

/**
 * 회원정보 조회 Hook (getMyInfo)
 * - 마이페이지 진입 시 호출. 회원정보 화면의 휴대전화 등은 이 API 응답을 기준으로 한다.
 */
export const useGetMyInfo = () =>
  useQuery({
    queryKey: MY_INFO_QUERY_KEY,
    queryFn: getMyInfo,
  })

type UpdateProfileRequest = { userName?: string; gender?: string; birthDate?: string }
type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

/**
 * 회원정보 변경 Hook
 * COMPONENT-GUIDE: 에러·성공 메시지는 model 훅에서 처리
 *
 * 수정 완료 후 별도 응답 동기화 없이 진입 시와 동일한 getMyInfo 를 재호출(MY_INFO_QUERY_KEY 무효화)
 * 해 폼·표시값을 최신 상태로 맞춘다. 헤더·스토어 정합은 ME_QUERY_KEY 무효화로 useGetMe 가 처리.
 */
export const useUpdateProfile = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) => updateProfileApi(data),
  })
  const { mutateAsync } = mutation

  const updateProfile = useCallback(
    async (data: UpdateProfileRequest) => {
      try {
        await mutateAsync(data)
        await alert.success(MSG.profile.updated)
        void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY })
        void queryClient.invalidateQueries({ queryKey: MY_INFO_QUERY_KEY })
      } catch {
        // 에러 alert: MutationCache.onError 전역 핸들러
      }
    },
    [mutateAsync, alert, queryClient]
  )

  return { ...mutation, updateProfile }
}

/**
 * 비밀번호 변경 Hook
 * COMPONENT-GUIDE: 에러·성공 메시지·성공 후 콜백은 model 훅에서 처리
 */
export const useChangePassword = (onSuccess?: () => void) => {
  const { alert } = useAlert()
  const mutation = useMutation({
    mutationFn: (data: ChangePasswordRequest) => updateChangePassword(data),
  })
  const { mutateAsync: mutateChangePassword } = mutation

  const changePassword = useCallback(
    async (data: ChangePasswordRequest) => {
      try {
        await mutateChangePassword(data)
        await alert.success(MSG.password.changed)
        onSuccess?.()
      } catch {
        // 에러 alert: MutationCache.onError 전역 핸들러
      }
    },
    [mutateChangePassword, alert, onSuccess]
  )

  return { ...mutation, changePassword }
}
