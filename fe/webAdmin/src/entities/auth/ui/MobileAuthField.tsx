/**
 * 휴대폰 인증 UI (Presentational)
 * Headless 훅(useMobileAuthFlow) 반환값 하나만 받아서 멍청하게 렌더링.
 * - formatSeconds: shared/lib/format에서 import해 MM:SS 변환
 * - 버튼 문구: status 기반 파생
 * - 휴대폰 번호: InputTel, 인증번호: Input
 */
import { fieldErrorId } from '@/shared/lib/fieldErrorUtils'
import { formatSeconds } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import type { MobileAuthBinding } from '@/shared/types/mobileAuth'
import { Button } from '@/shared/ui/button'
import { Field, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputTel } from '@/shared/ui/input-tel'
export interface MobileAuthFieldProps {
  auth: MobileAuthBinding
}

const DEFAULT_PHONE_LABEL = '휴대전화번호'
const DEFAULT_PHONE_PLACEHOLDER = '숫자만 입력해 주세요.'
const DEFAULT_AUTH_CODE_PLACEHOLDER = '인증번호'

export const MobileAuthField = ({ auth }: MobileAuthFieldProps) => {
  const {
    status,
    resendTimer,
    authCodeTimer,
    authCodeSent,
    mobileVerified,
    onSendCode,
    onVerify,
    phone,
    authCode,
    sendError,
    verifyError,
  } = auth

  const phoneId = phone.id ?? 'mobile-auth-phone'
  const authCodeId = authCode.id ?? 'mobile-auth-code'
  const phoneLabel = phone.label ?? DEFAULT_PHONE_LABEL
  const phonePlaceholder = phone.placeholder ?? DEFAULT_PHONE_PLACEHOLDER
  const authCodePlaceholder = authCode.placeholder ?? DEFAULT_AUTH_CODE_PLACEHOLDER

  // 재전송: 전송 중이거나 1분 대기 타이머 중이거나 인증 완료 시 비활성화
  const sendDisabled = status === 'sending' || resendTimer > 0 || mobileVerified

  const getSendButtonText = (): string => {
    switch (status) {
      case 'sending': return '전송 중...'
      case 'verified': return '재전송'
      case 'sent': return `재전송${resendTimer > 0 ? ` ${formatSeconds(resendTimer)}` : ''}`
      default: return '인증번호 전송'
    }
  }

  const getVerifyButtonText = (): string => {
    switch (status) {
      case 'verified':
        return '인증완료'
      case 'verifying':
        return '확인 중...'
      default:
        return '인증번호 확인'
    }
  }

  const sendButtonText = getSendButtonText()
  const verifyButtonText = getVerifyButtonText()

  const hasAuthCodeValue = (authCode.value ?? '').trim().length > 0
  const clearBesideTimer = hasAuthCodeValue && authCodeTimer > 0
  const needTimerSpace = authCodeTimer > 0 && !hasAuthCodeValue

  return (
    <>
      <Field>
        <FieldLabel htmlFor={phoneId} className="mb-2">
          {phoneLabel}
        </FieldLabel>
        <div className="flex gap-2">
          <InputTel
            id={phoneId}
            placeholder={phonePlaceholder}
            value={phone.value}
            onChange={phone.onChange}
            disabled={phone.disabled}
            error={phone.error}
            className="flex-1 w-full"
            aria-describedby={fieldErrorId(phoneId, phone.error)}
          />
          <Button
            type="button"
            variant="common"
            size="lg"
            className="w-[132px] shrink-0"
            onClick={onSendCode}
            disabled={sendDisabled}
          >
            {sendButtonText}
          </Button>
        </div>
        {sendError && (
          <p id={fieldErrorId(phoneId)} className="text-body-6 text-danger mt-2">{sendError}</p>
        )}
      </Field>

      {authCodeSent && (
        <Field>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                id={authCodeId}
                type="text"
                inputMode="numeric"
                placeholder={authCodePlaceholder}
                value={authCode.value}
                onChange={(e) => authCode.onChange(e.target.value)}
                error={authCode.error}
                maxLength={6}
                disabled={mobileVerified}
                aria-describedby={fieldErrorId(authCodeId, authCode.error)}
                className={cn(
                  'w-full',
                  clearBesideTimer && [
                    'pr-[92px]',
                    'group-focus-within/input-wrap:!pr-[92px]',
                  ],
                  needTimerSpace && [
                    'pr-16',
                    'group-focus-within/input-wrap:!pr-16',
                  ],
                )}
                clearButtonWrapperClassName={
                  clearBesideTimer ? 'right-16' : undefined
                }
              />
              {authCodeTimer > 0 && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-500 text-body-4 font-medium pointer-events-none">
                  {formatSeconds(authCodeTimer)}
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="common"
              size="lg"
              className="w-[132px]"
              onClick={onVerify}
              disabled={mobileVerified || (authCodeSent && authCodeTimer <= 0)}
            >
              {verifyButtonText}
            </Button>
          </div>
          {verifyError && (
            <p id={fieldErrorId(authCodeId)} className="text-body-6 text-danger mt-2">{verifyError}</p>
          )}
        </Field>
      )}
    </>
  )
}
MobileAuthField.displayName = 'MobileAuthField'
