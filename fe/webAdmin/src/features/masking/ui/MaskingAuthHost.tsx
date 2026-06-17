/**
 * 마스킹 인증 글로벌 호스트
 *
 * AppProviders 트리에 1회 마운트. AlertProvider와 동일한 패턴 — 어디서든 호출하면 글로벌 팝업이 열림.
 * useRequireMaskingAuth가 maskingAuthHostStore.request() 를 호출하면 MaskingTogglePopup 을 띄운다.
 *
 * 팝업 자체의 SMS 인증·grant·revoke·invalidate 흐름은 useMaskingToggle 에 위임.
 * 호스트는 host store ↔ toggle.open 연결만 담당한다.
 */
import { useEffect } from 'react'

import { useMaskingAuthHostStore } from '../maskingAuthHostStore'
import { useMaskingToggle } from '../useMaskingToggle'
import { MaskingTogglePopup } from './MaskingTogglePopup'

export const MaskingAuthHost = () => {
  const isRequested = useMaskingAuthHostStore((s) => s.isRequested)
  const dismiss = useMaskingAuthHostStore((s) => s.dismiss)
  const {
    open,
    setOpen,
    openPopup,
    authProps,
    mobileVerified,
    reasonOptions,
    reasonType,
    setReasonType,
    handleGrant,
    grantPending,
  } = useMaskingToggle()

  // host 요청 → 팝업 open (중복 open 방지)
  useEffect(() => {
    if (isRequested && !open) {
      openPopup()
    }
  }, [isRequested, open, openPopup])

  // 팝업 닫힘(취소·인증 완료) → host 트리거 리셋
  useEffect(() => {
    if (!open && isRequested) {
      dismiss()
    }
  }, [open, isRequested, dismiss])

  return (
    <MaskingTogglePopup
      open={open}
      onOpenChange={setOpen}
      auth={authProps}
      mobileVerified={mobileVerified}
      reasonOptions={reasonOptions}
      reasonType={reasonType}
      onReasonTypeChange={setReasonType}
      onGrant={handleGrant}
      grantPending={grantPending}
    />
  )
}
MaskingAuthHost.displayName = 'MaskingAuthHost'
