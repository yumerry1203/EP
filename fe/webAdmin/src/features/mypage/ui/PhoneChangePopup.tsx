/**
 * 휴대전화번호 변경 팝업 (Figma: 휴대전화번호 변경)
 * 공통 UI 사용: entities/auth MobileAuthField (docs: 플로우·UI 공통화)
 */
import { MobileAuthField } from '@/entities/auth/ui/MobileAuthField'
import type { MobileAuthBinding } from '@/shared/types/mobileAuth'
import { Popup } from '@/shared/ui/popup'
export interface PhoneChangePopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** useMobileAuthFieldProps(flow, standalone 옵션) 반환 auth 객체 */
  auth: MobileAuthBinding
  onConfirm: () => void
  confirmPending: boolean
}

export const PhoneChangePopup = ({
  open,
  onOpenChange,
  auth,
  onConfirm,
  confirmPending,
}: PhoneChangePopupProps) => {
  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="휴대전화번호 변경"
      size="sm"
      hideCancel
      confirmText="변경"
      confirmDisabled={!auth.mobileVerified || confirmPending}
      onConfirm={onConfirm}
    >
      <div className="space-y-2">
        <MobileAuthField auth={auth} />
      </div>
    </Popup>
  )
}
PhoneChangePopup.displayName = 'PhoneChangePopup'
