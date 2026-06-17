/**
 * 구성원 정보 수정 팝업
 * 폼 상태는 부모(useMemberListPage)가 보유하고 form을 props로 전달.
 * 폼 값은 팝업 오픈 시 getUserDetail 응답으로 채운다(마스킹 해제 후 재조회 시 동기화).
 *
 * 마스킹 인증 가드:
 * - open=true 마운트 시 useRequireMaskingAuth가 글로벌 인증 팝업 자동 트리거
 * - 미인증/만료 시 fieldset disabled로 모든 입력 차단 + 수정 버튼 disabled (서버도 차단)
 */
import { useCodeList } from '@repo/common-code'
import type { UseFormReturn } from 'react-hook-form'
import { Controller, FormProvider } from 'react-hook-form'

import { type MemberEditFormData } from '@/features/company/group/list/memberEditSchema'
import { useMaskingEnabled } from '@/features/masking/useMaskingEnabled'
import { useRequireMaskingAuth } from '@/features/masking/useRequireMaskingAuth'
import { SelectBox } from '@/shared/components/combobox'
import { useGenderOptions } from '@/shared/hooks/useGenderOptions'
import { fieldErrorId } from '@/shared/lib/fieldErrorUtils'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputEmail } from '@/shared/ui/input-email'
import { InputTel } from '@/shared/ui/input-tel'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Popup } from '@/shared/ui/popup'
import { RadioCardGroup } from '@/shared/ui/radio-card'
export interface MemberEditPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  form: UseFormReturn<MemberEditFormData>
  /** getUserDetail 최초 조회 중 */
  detailLoading?: boolean
  /** 선택한 구성원의 권한 코드(`R`이면 권한 RadioCardGroup 비활성화) */
  selectedAuthRole?: string
  /** 수정 API 진행 중 등 확인 버튼 비활성화 */
  confirmDisabled?: boolean
}

export const MemberEditPopup = ({
  open,
  onOpenChange,
  onConfirm,
  form,
  detailLoading = false,
  selectedAuthRole,
  confirmDisabled,
}: MemberEditPopupProps) => {
  // 팝업 open=true 마운트 시 마스킹 세션 미인증이면 글로벌 인증 팝업 자동 트리거
  useRequireMaskingAuth({ enabled: open })
  // 마스킹 미인증/만료 시 모든 입력·수정 버튼 차단 (서버도 차단하지만 FE 사전 차단으로 사용자 작업 손실 방지)
  const maskingEnabled = useMaskingEnabled()

  const { options: genderOptions } = useGenderOptions({ valueType: 'code' })
  const { list: jobGradeOptions } = useCodeList('OFFICE_POSITION')
  const { list: jobTitleOptions } = useCodeList('OFFICE_DUTY')
  const { list: authOptions } = useCodeList('ROLE', true)
  const isAuthSectionDisabled = selectedAuthRole === 'R'
  const { isValid } = form.formState
  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="구성원 정보 수정"
      size="sm"
      cancelText="취소"
      confirmText="수정"
      onConfirm={onConfirm}
      confirmDisabled={confirmDisabled || detailLoading || !maskingEnabled || !isValid}
    >
      <div>
        {detailLoading ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <LoadingSpinner />
          </div>
        ) : (
          <FormProvider {...form}>
            <form className="space-y-10" noValidate onSubmit={(e) => e.preventDefault()}>
              <fieldset disabled={!maskingEnabled} className="m-0 space-y-10 border-0 p-0">
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center text-title-6">기본 정보</div>
                  <Controller
                    name="email"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <div className="flex items-center gap-2">
                          <FieldLabel htmlFor="email" className="mb-2">
                            이메일 주소(ID)
                          </FieldLabel>
                        </div>
                        <InputEmail {...field} id="email" disabled />
                      </Field>
                    )}
                  />
                  <Controller
                    name="userName"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel htmlFor="userName" className="mb-2">
                          이름
                        </FieldLabel>
                        <Input
                          {...field}
                          id="userName"
                          placeholder="이름을 입력해 주세요."
                          error={!!fieldState.error}
                        />
                        <FieldError id={fieldErrorId('userName')} errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                  <Controller
                    name="mobileNo"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="mobileNo" className="mb-2">
                          휴대전화번호
                        </FieldLabel>
                        <InputTel
                          {...field}
                          id="mobileNo"
                          value={field.value}
                          onChange={(v) => field.onChange(v)}
                          disabled
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="gender"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel className="mb-2">성별</FieldLabel>
                        <RadioCardGroup
                          items={genderOptions}
                          value={field.value ?? ''}
                          onChange={(value) => field.onChange(value)}
                          columns={2}
                          // RadioCardGroup은 button이 아닌 div + onClick 패턴이라 fieldset disabled의 영향을 받지 않음 — 명시 전달
                          disabled={!maskingEnabled}
                        />
                        <FieldError id={fieldErrorId('gender')} errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center text-title-6">권한 설정</div>
                  <Controller
                    name="userRole"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel className="mb-2">권한</FieldLabel>
                        <RadioCardGroup
                          items={authOptions}
                          value={field.value}
                          onChange={field.onChange}
                          columns={3}
                          itemClassName="!py-1.5"
                          // 권한이 R(대표관리자)이거나 마스킹 미인증/만료면 변경 차단
                          disabled={isAuthSectionDisabled || !maskingEnabled}
                        />
                        <FieldError id={fieldErrorId('userRole')} errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                  <Controller
                    name="orgnzName"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="orgnzName" className="mb-2">
                          조직
                        </FieldLabel>
                        <Input {...field} id="orgnzName" disabled />
                      </Field>
                    )}
                  />
                  <Controller
                    name="officePosition"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel htmlFor="officePosition" className="mb-2">
                          직급
                        </FieldLabel>
                        <SelectBox
                          id="officePosition"
                          items={jobGradeOptions}
                          value={field.value}
                          onChange={(value) => {
                            field.onChange(value)
                            field.onBlur()
                          }}
                          placeholder="직급을 선택해 주세요."
                          width="w-full"
                          error={!!fieldState.error}
                        />
                        <FieldError
                          id={fieldErrorId('officePosition')}
                          errors={[fieldState.error]}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="officeDuty"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field>
                        <FieldLabel htmlFor="officeDuty" className="mb-2">
                          직책
                        </FieldLabel>
                        <SelectBox
                          id="officeDuty"
                          items={jobTitleOptions}
                          value={field.value}
                          onChange={(value) => {
                            field.onChange(value)
                            field.onBlur()
                          }}
                          placeholder="직책을 선택해 주세요."
                          width="w-full"
                          error={!!fieldState.error}
                        />
                        <FieldError id={fieldErrorId('officeDuty')} errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                </div>
              </fieldset>
            </form>
          </FormProvider>
        )}
      </div>
    </Popup>
  )
}

MemberEditPopup.displayName = 'MemberEditPopup'
