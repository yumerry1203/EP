/**
 * PII 마스킹 해제 팝업 — SMS 인증 + 열람 사유 선택
 *
 * 단일 팝업 내에서:
 * 1. 휴대폰 SMS 인증 (MobileAuthField)
 * 2. 인증 완료 후: 열람 사유 드롭다운 (고객 응대 / 내부 확인 / 오류 조회 / 기타)
 *    - 열람 사유는 공통코드 UNMASKING_REASON 그룹 codeId 선택만 허용 (자유 텍스트 입력 없음)
 */
import { MobileAuthField } from '@/entities/auth/ui/MobileAuthField'
import { SelectBox } from '@/shared/components/combobox'
import type { MobileAuthBinding } from '@/shared/types/mobileAuth'
import { FieldLabel } from '@/shared/ui/field'
import { Popup } from '@/shared/ui/popup'
export interface MaskingTogglePopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  auth: MobileAuthBinding
  mobileVerified: boolean
  reasonOptions: { value: string; label: string }[]
  reasonType: string
  onReasonTypeChange: (value: string) => void
  onGrant: () => void
  grantPending: boolean
}

export const MaskingTogglePopup = ({
  open,
  onOpenChange,
  auth,
  mobileVerified,
  reasonOptions,
  reasonType,
  onReasonTypeChange,
  onGrant,
  grantPending,
}: MaskingTogglePopupProps) => {
  const isReasonFilled = reasonType !== ''

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="정보 열람 인증"
      size="sm"
      confirmText="열람"
      confirmDisabled={!mobileVerified || !isReasonFilled || grantPending}
      onConfirm={onGrant}
    >
      <div className="space-y-6">
        <p className="text-body-2 text-gray-3 text-center">
          마스킹 해제를 위해 본인 확인이 필요합니다.<br />
          등록된 휴대폰 번호로 인증번호가 발송됩니다.
        </p>

        <MobileAuthField auth={auth} />

        {auth.authCodeSent && (
          <div className="space-y-3">
            <div>
              <FieldLabel
                htmlFor="masking-unmasking-reason"
                className="text-body-4 text-gray-4 mb-1.5"
              >
                열람 사유 <span className="text-danger">*</span>
              </FieldLabel>
              <SelectBox
                id="masking-unmasking-reason"
                items={reasonOptions}
                value={reasonType}
                onChange={onReasonTypeChange}
                placeholder="열람 사유를 선택해 주세요"
              />
            </div>
          </div>
        )}
      </div>
    </Popup>
  )
}
MaskingTogglePopup.displayName = 'MaskingTogglePopup'
