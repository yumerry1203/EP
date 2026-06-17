import { useMemo, useState } from 'react'

import type { PasswordChangeForm, ValidationResult } from '../types'
import { useChangePassword } from './useChangePassword'

/**
 * 비밀번호 변경 페이지 상태 관리 hook
 * api: POST /app/v1/mypage/updateChangePassword
 * 성공 시 세션 무효화 → useChangePassword onSuccess에서 자동 로그아웃 처리
 */
export const usePasswordChangePage = () => {
  const { mutateAsync: changePassword, isPending } = useChangePassword()

  const [formData, setFormData] = useState<PasswordChangeForm>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const [showCurrentPasswordValidation, setShowCurrentPasswordValidation] = useState(false)
  const [showConfirmPasswordValidation, setShowConfirmPasswordValidation] = useState(false)

  const handleCurrentPasswordChange = (value: string) => {
    setFormData((prev) => ({ ...prev, currentPassword: value }))
    if (showCurrentPasswordValidation) {
      setShowCurrentPasswordValidation(false)
    }
  }

  const currentPasswordValidation = useMemo<ValidationResult>(() => {
    if (!showCurrentPasswordValidation) return { isValid: null, message: null }
    if (formData.currentPassword.length === 0) return { isValid: null, message: null }
    return { isValid: true, message: null }
  }, [formData.currentPassword, showCurrentPasswordValidation])

  const handleNewPasswordChange = (value: string) => {
    setFormData((prev) => ({ ...prev, newPassword: value }))
  }

  const handleConfirmPasswordChange = (value: string) => {
    setFormData((prev) => ({ ...prev, confirmPassword: value }))
    if (showConfirmPasswordValidation) {
      setShowConfirmPasswordValidation(false)
    }
  }

  const isPasswordsMatch = useMemo(() => {
    return formData.newPassword === formData.confirmPassword
  }, [formData.newPassword, formData.confirmPassword])

  const confirmPasswordValidation = useMemo<ValidationResult>(() => {
    if (!showConfirmPasswordValidation) return { isValid: null, message: null }
    if (formData.confirmPassword.length === 0) return { isValid: null, message: null }
    if (isPasswordsMatch) return { isValid: true, message: '비밀번호가 일치합니다.' }
    return { isValid: false, message: '비밀번호가 일치하지 않습니다.' }
  }, [showConfirmPasswordValidation, formData.confirmPassword, isPasswordsMatch])

  const passwordRequirements = useMemo(() => {
    const { newPassword, currentPassword } = formData
    const hasEnglish = /[a-zA-Z]/.test(newPassword)
    const hasNumber = /[0-9]/.test(newPassword)
    // 서버 허용 특수문자 8종 SSOT (features/auth/validation.ts passwordSchema ·
    // shared/ui/password-requirements.tsx 와 동일) — 범위 밖 문자로 체크하면
    // UI 는 충족인데 서버가 거부하는 불일치가 생긴다.
    const hasSpecialChar = /[@$!%*#?&]/.test(newPassword)
    const isValidLength = newPassword.length >= 8 && newPassword.length <= 20
    const isDifferent =
      currentPassword.length > 0 && newPassword !== currentPassword && newPassword.length > 0

    return [
      { label: '영문', isValid: hasEnglish },
      { label: '숫자', isValid: hasNumber },
      { label: '특수문자', isValid: hasSpecialChar },
      { label: '8자~20자 이내', isValid: isValidLength },
      { label: '기존 비밀번호와 다름', isValid: isDifferent },
    ]
  }, [formData])

  const isAllRequirementsMet = useMemo(() => {
    return passwordRequirements.every((req) => req.isValid)
  }, [passwordRequirements])

  const isChangeButtonEnabled = useMemo(() => {
    return (
      formData.currentPassword.length > 0 &&
      formData.newPassword.length > 0 &&
      formData.confirmPassword.length > 0 &&
      isAllRequirementsMet &&
      isPasswordsMatch &&
      !isPending
    )
  }, [formData, isAllRequirementsMet, isPasswordsMatch, isPending])

  const handleChangeClick = async () => {
    setShowCurrentPasswordValidation(true)
    setShowConfirmPasswordValidation(true)

    if (!isPasswordsMatch) return

    try {
      await changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      })
      // useChangePassword onSuccess에서 자동 로그아웃 처리
    } catch {
      // 에러 toast 는 전역 MutationCache.onError (서버 message 그대로) 처리
    }
  }

  return {
    formData,
    // PasswordRequirements에 현재 입력 중인 currentPassword 전달 (기존 비밀번호와 다름 요건 체크용)
    existingPassword: formData.currentPassword,
    currentPasswordValidation,
    confirmPasswordValidation,
    passwordRequirements,
    isChangeButtonEnabled,
    isPending,
    handleCurrentPasswordChange,
    handleNewPasswordChange,
    handleConfirmPasswordChange,
    handleChangeClick,
  }
}
