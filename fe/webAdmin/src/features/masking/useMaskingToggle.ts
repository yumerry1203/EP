/**
 * PII 마스킹 해제 토글 훅
 *
 * SMS 인증(MU) → 사유 선택 → grantMaskUnlock → 세션 활성화 + 활성 쿼리 invalidate(refetch)
 * revoke: 확인 팝업 없음 — 스위치 즉시 OFF(낙관적) → revokeMaskUnlock(성공 시) → 세션 비활성화 + invalidate
 *
 * 패턴 참조: features/mypage/usePhoneChangePopup.ts
 */
import { getApiErrorMessage } from '@repo/api'
import { AUTH_TYPE_MASK_UNLOCK } from '@repo/api/mobile-auth'
import { grantMaskUnlock, refreshMaskUnlock, revokeMaskUnlock } from '@repo/api/pii-mask-unlock'
import { useCodeList } from '@repo/common-code'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { useMobileAuthFieldProps } from '@/entities/auth/useMobileAuthFieldProps'
import { useMaskingSessionStore } from '@/entities/masking/store'
import { useAlert } from '@/shared/hooks/useAlert'
import { useMobileAuthFlow } from '@/shared/hooks/useMobileAuthFlow'
import { MSG } from '@/shared/messages/ko'

export const useMaskingToggle = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const maskingGrant = useMaskingSessionStore((s) => s.grant)
  const maskingRevoke = useMaskingSessionStore((s) => s.revoke)
  const maskingEnabled = useMaskingSessionStore((s) => s.enabled)
  const user = useAuthStore((s) => s.user)
  const { list: reasonOptions } = useCodeList('UNMASKING_REASON')

  const [open, setOpen] = useState(false)
  const [reasonType, setReasonType] = useState('')

  const refreshMutation = useMutation({ mutationFn: refreshMaskUnlock, meta: { silent: true } })
  const grantMutation = useMutation({
    mutationFn: (params: { authKey: string; unmaskingReason: string }) => grantMaskUnlock(params),
    meta: { silent: true },
  })
  const revokeMutation = useMutation({ mutationFn: revokeMaskUnlock, meta: { silent: true } })

  const handleRefresh = useCallback(async () => {
    try {
      const response = await refreshMutation.mutateAsync()
      maskingGrant(response)
      await queryClient.invalidateQueries({ refetchType: 'active' })
      await alert.success(MSG.masking.refreshed)
    } catch (error) {
      // 마스킹 에러 문구도 서버 message 그대로(FE 폴백 없음) — 권한/횟수초과 코드별 문구도 서버 위임
      const message = getApiErrorMessage(error, '')
      if (message) await alert.error(message)
    }
  }, [refreshMutation, maskingGrant, queryClient, alert])

  /** revoke 클릭 직후 스위치를 즉시 끄기 위한 낙관적 상태(API 실패 시 되돌림) */
  const [revokeOptimisticOff, setRevokeOptimisticOff] = useState(false)

  const flow = useMobileAuthFlow({
    requiresAuth: true,
    authType: AUTH_TYPE_MASK_UNLOCK,
    sendSuccessMessage: MSG.mobileAuth.codeSent,
    verifySuccessMessage: MSG.mobileAuth.verified,
    // getUserContext.mobileNo는 마스킹 적용값 — 클라이언트 형식 검증 불가.
    // MU 타입에서 서버는 세션 기반으로 실제 전화번호에 SMS를 발송하므로 클라이언트 검증 생략.
    skipPhoneValidation: true,
  })

  const authProps = useMobileAuthFieldProps(flow, {
    phoneLabel: '휴대전화번호',
    phoneId: 'masking-phone',
    codeId: 'masking-code',
    phoneDisabled: true,
    initialPhone: user?.mobileNo ?? '',
  })

  const resetAuth = useMemo(() => authProps.reset ?? (() => {}), [authProps.reset])
  const { reset: flowReset } = flow

  const openPopup = useCallback(() => {
    flowReset()
    resetAuth()
    setReasonType('')
    setOpen(true)
  }, [flowReset, resetAuth])

  const handleGrant = useCallback(async () => {
    if (!flow.mobileVerified || !flow.authKey) {
      await alert.error(MSG.masking.smsAuthRequired)
      return
    }
    if (!reasonType) {
      await alert.error(MSG.masking.reasonRequired)
      return
    }

    try {
      const response = await grantMutation.mutateAsync({
        authKey: flow.authKey,
        unmaskingReason: reasonType,
      })
      maskingGrant(response)
      await queryClient.invalidateQueries({ refetchType: 'active' })
      await alert.success(MSG.masking.unlocked)
      setOpen(false)
    } catch (error) {
      // 마스킹 에러 문구도 서버 message 그대로(FE 폴백 없음) — 권한/횟수초과 코드별 문구도 서버 위임
      const message = getApiErrorMessage(error, '')
      if (message) await alert.error(message)
    }
  }, [
    flow.mobileVerified,
    flow.authKey,
    reasonType,
    grantMutation,
    maskingGrant,
    queryClient,
    alert,
  ])

  const handleRevoke = useCallback(async () => {
    setRevokeOptimisticOff(true)
    try {
      await revokeMutation.mutateAsync()
      maskingRevoke()
      setRevokeOptimisticOff(false)
      await queryClient.invalidateQueries({ refetchType: 'active' })
      await alert.info(MSG.masking.hidden)
    } catch {
      setRevokeOptimisticOff(false)
    }
  }, [revokeMutation, maskingRevoke, queryClient, alert])

  return {
    // 팝업 제어
    open,
    setOpen,
    openPopup,
    // SMS 인증
    authProps,
    mobileVerified: flow.mobileVerified,
    // 사유
    reasonOptions,
    reasonType,
    setReasonType,
    // grant/revoke/refresh
    handleGrant,
    grantPending: grantMutation.isPending,
    handleRevoke,
    revokePending: revokeMutation.isPending,
    handleRefresh,
    refreshPending: refreshMutation.isPending,
    // 세션 상태
    enabled: maskingEnabled,
    /** 헤더 Switch: grant 완료 전까지 서버 세션과 동일, revoke 클릭 시 즉시 OFF(낙관적) */
    switchChecked: maskingEnabled && !revokeOptimisticOff,
  }
}
