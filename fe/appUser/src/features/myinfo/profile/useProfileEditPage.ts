import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'

import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

import type { ProfileEditForm } from '../types'
import { useUserProfile } from '../useUserProfile'
import { useUpdateProfile } from './useUpdateProfile'

/**
 * 프로필 수정 페이지 상태 관리 hook
 * - useUserProfile()로 서버 데이터 로드 후 폼 1회 초기화
 * - initialDataRef: 변경 여부 비교 기준값 (서버 원본)
 */
export const useProfileEditPage = () => {
  const router = useRouter()
  const updateProfile = useUpdateProfile()
  const { data: profile, isLoading: isProfileLoading } = useUserProfile()

  const [formData, setFormData] = useState<ProfileEditForm>({
    name: '',
    email: '',
    phone: '',
    gender: 'male',
  })

  // 서버 원본값 — 변경 여부 비교 기준 (initializedRef로 1회만 설정)
  const initialDataRef = useRef<ProfileEditForm>({ name: '', email: '', phone: '', gender: 'male' })
  const initializedRef = useRef(false)

  useEffect(() => {
    if (profile && !initializedRef.current) {
      initializedRef.current = true
      const initial: ProfileEditForm = {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        gender: profile.genderCode === 'F' ? 'female' : 'male',
      }
      initialDataRef.current = initial
      setFormData(initial)
    }
  }, [profile])

  /**
   * 변경 사항이 있는지 체크 (유효한 변경만)
   */
  const hasChanges = useMemo(() => {
    const nameChanged = formData.name !== initialDataRef.current.name
    const genderChanged = formData.gender !== initialDataRef.current.gender
    const isValidName = formData.name.length >= 2 && formData.name.length <= 15
    return (nameChanged || genderChanged) && isValidName
  }, [formData])

  const handleNameChange = (value: string) => {
    if (value.length <= 15) {
      setFormData((prev) => ({ ...prev, name: value }))
    }
  }

  const handleGenderChange = (value: string) => {
    setFormData((prev) => ({ ...prev, gender: value as 'male' | 'female' }))
  }

  const handlePhoneChangeClick = () => {
    router.push(toHref('/(app)/myinfo/profile/edit/phone'))
  }

  const handleConfirmClick = async () => {
    try {
      await updateProfile.mutateAsync(formData)
      useToastStore.getState().success(MSG.profile.updated)
      router.back()
    } catch {
      // 에러 toast 는 전역 MutationCache.onError (서버 message 그대로) 처리
    }
  }

  return {
    formData,
    hasChanges,
    isLoading: isProfileLoading || updateProfile.isPending,
    handleNameChange,
    handleGenderChange,
    handlePhoneChangeClick,
    handleConfirmClick,
  }
}
