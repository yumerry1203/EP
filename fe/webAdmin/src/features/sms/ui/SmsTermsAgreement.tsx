import { Link } from '@tanstack/react-router'
import { useCallback, useMemo } from 'react'

import {
  type SmsTermsAgreementState,
  smsTermsAllAccepted,
} from '@/features/sms/smsTermsAgreementState'
import { Checkbox } from '@/shared/ui/checkbox'

type SmsTermsAgreementProps = {
  value: SmsTermsAgreementState
  onChange: (next: SmsTermsAgreementState) => void
  /** 보기 링크 목적지(실제 항목별 상세는 라우트 확장 시 분기) */
  termsTo?: string
}

type RowKey = keyof SmsTermsAgreementState

const ROWS: {
  key: RowKey
  label: string
}[] = [
  { key: 'age14', label: '[필수] 만 14세 이상입니다.' },
  { key: 'privacyCollect', label: '[필수] 개인정보 수집 및 이용동의' },
  { key: 'serviceTerms', label: '[필수] 서비스 이용약관' },
  { key: 'thirdParty', label: '[필수] 개인정보 제3자 제공 동의' },
]

/**
 * SMS 초대 약관
 * - 전체 동의  + 필수 4행
 */
export const SmsTermsAgreement = ({
  value,
  onChange,
  termsTo = '/sms/terms',
}: SmsTermsAgreementProps) => {
  const allOn = useMemo(() => smsTermsAllAccepted(value), [value])

  const setAll = useCallback(
    (checked: boolean) => {
      const next = {
        age14: checked,
        privacyCollect: checked,
        serviceTerms: checked,
        thirdParty: checked,
      }
      onChange(next)
    },
    [onChange],
  )

  const setOne = useCallback(
    (key: RowKey, checked: boolean) => {
      onChange({ ...value, [key]: checked })
    },
    [onChange, value],
  )

  return (
    <div className="flex w-full flex-col gap-4">
      {/* 전체 동의 */}
      <div className="flex h-14 w-full items-center gap-3 rounded-md bg-muted px-6">
        <Checkbox
          id="sms-terms-agree-all"
          checked={allOn}
          onCheckedChange={(v) => {
            setAll(v === true)
          }}
        />
        <label htmlFor="sms-terms-agree-all" className="text-body-1">
          약관에 전체 동의합니다.
        </label>
      </div>

      {/* 필수 항목 */}
      <div className="flex flex-col gap-6 px-6">
        {ROWS.map((row) => (
          <div key={row.key} className="flex w-full items-center gap-3">
            <Checkbox
              id={`sms-terms-${row.key}`}
              checked={value[row.key]}
              onCheckedChange={(v) => {
                setOne(row.key, v === true)
              }}
            />
            <label
              htmlFor={`sms-terms-${row.key}`}
              className="flex min-w-0 flex-1 text-body-5"
            >
              {row.label}
            </label>
            <Link
              to={termsTo}
              className="shrink-0 text-body-4 text-gray-2 underline underline-offset-2"
              onClick={(e) => {
                e.stopPropagation()
              }}
            >
              보기
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
SmsTermsAgreement.displayName = 'SmsTermsAgreement'
