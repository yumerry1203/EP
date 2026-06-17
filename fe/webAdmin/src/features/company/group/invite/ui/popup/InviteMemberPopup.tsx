/**
 * 구성원 초대 팝업: 개별 초대 / 일괄 초대 탭
 * 폼 상태는 부모가 보유하고 form을 props로 전달.
 */
import type { BulkInviteUploadResponse } from '@repo/api/user-file'
import { useCodeList } from '@repo/common-code'
import { useEffect, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { Controller, FormProvider } from 'react-hook-form'

import { INVITE_MENU_TABS } from '@/features/company/group/constants'
import { useInviteMemberFile } from '@/features/company/group/invite/useInviteMemberFile'
import { useOrgnzOptions } from '@/features/company/group/invite/useOrgnzOptions'
import { type InviteMemberFormData } from '@/features/company/group/inviteMemberSchema'
import { SelectBox } from '@/shared/components/combobox'
import { FileUpload } from '@/shared/components/file-upload'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { validateXlsxFile } from '@/shared/lib/validateXlsxFile'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputTel } from '@/shared/ui/input-tel'
import { Popup } from '@/shared/ui/popup'
import { RadioCardGroup } from '@/shared/ui/radio-card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'
export interface InviteMemberPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 개별초대 탭: 폼 검증 후 초대 API */
  onConfirm: () => void
  /** 일괄초대 업로드 성공 후 결과 팝업 표시 */
  onPackageConfirm?: (result: BulkInviteUploadResponse) => void
  confirmDisabled: boolean
  form: UseFormReturn<InviteMemberFormData>
  /** 행사 선택 버튼 클릭 시 (selectEvent 모달 열기) */
  onOpenSelectEvent: () => void
  /** 선택 취소 버튼 클릭 시 (선택 행사·행사 권한·참가자명 초기화) */
  onClearSelectEvent: () => void
  /** 일괄초대 대상 회사 clientNo (선택한 조직의 소속 회사) */
  targetClientNo: number | undefined
}

export const InviteMemberPopup = ({
  open,
  onOpenChange,
  onConfirm,
  onPackageConfirm,
  confirmDisabled,
  form,
  onOpenSelectEvent,
  onClearSelectEvent,
  targetClientNo,
}: InviteMemberPopupProps) => {
  const [activeTab, setActiveTab] = useState<(typeof INVITE_MENU_TABS)[number]['value']>(
    INVITE_MENU_TABS[0].value
  )
  /** 일괄초대: 엑셀(.xlsx)이 아닐 때 인풋 아래 경고 */
  const [bulkUploadFormatError, setBulkUploadFormatError] = useState<string | null>(null)
  /** 일괄초대: 초대 버튼 클릭 시 전송할 파일 */
  const [selectedBulkFile, setSelectedBulkFile] = useState<File | null>(null)

  // 팝업이 열릴 때마다 첫 번째 탭(개별 초대)으로 초기화
  useEffect(() => {
    if (open) {
      setActiveTab(INVITE_MENU_TABS[0].value)
      setBulkUploadFormatError(null)
      setSelectedBulkFile(null)
    }
  }, [open])

  const { options: orgnzOptions } = useOrgnzOptions({ enabled: open, targetClientNo })
  const { list: jobOptions } = useCodeList('OFFICE_POSITION')
  const { list: jobTitleOptions } = useCodeList('OFFICE_DUTY')
  const { list: eventRoleOptions } = useCodeList('EVENT_ROLE')
  const { list: orgnzRoleOptions } = useCodeList('ROLE', true)
  const { errors } = form.formState
  // 검증(superRefine)·API(insertInviteUser)와 동일 — eventNo 존재 여부가 행사 선택의 정본
  const hasSelectedEvent = form.watch('eventNo') != null
  // 일괄초대 탭: 양식 다운로드 / 엑셀 업로드 핸들러
  const {
    handleDownloadTemplate,
    uploadBulkInviteFile,
    isDownloadingTemplate,
    isUploadingBulkInvite,
  } = useInviteMemberFile(targetClientNo)

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="구성원 초대"
      size="sm"
      cancelText="취소"
      confirmText="초대"
      onConfirm={async () => {
        if (activeTab === 'package') {
          if (!selectedBulkFile) {
            return
          }
          const result = await uploadBulkInviteFile(selectedBulkFile)
          if (result) {
            setSelectedBulkFile(null)
            setBulkUploadFormatError(null)
            onOpenChange(false)
            onPackageConfirm?.(result)
          }
          return
        }
        onConfirm()
      }}
      confirmDisabled={
        activeTab === 'individual'
          ? confirmDisabled || !form.formState.isValid
          : confirmDisabled || isUploadingBulkInvite || !selectedBulkFile
      }
    >
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as (typeof INVITE_MENU_TABS)[number]['value'])}
      >
        <TabsList className="sticky -top-1 z-sticky bg-white">
          {INVITE_MENU_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="individual">
          <div className="pb-3 pt-10">
            <FormProvider {...form}>
              <form className="space-y-10" noValidate onSubmit={(e) => e.preventDefault()}>
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center text-title-6">
                    기본 정보
                    <Tooltip className="ml-1">
                      <TooltipContent side="bottom" align="start" className="max-w-[360px]">
                        <ul className="list-disc space-y-2 pl-4">
                          <li>등록한 이메일 주소가 ID로 등록됩니다.</li>
                          <li>입력한 이름은 초대받은 구성원이 회원가입 시 수정할 수 있습니다.</li>
                          <li>재초대는 조직 관리자에게 요청해 주세요.</li>
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </div>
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
                        <Input
                          {...field}
                          id="email"
                          type="email"
                          placeholder="초대할 이메일 주소를 입력해 주세요."
                          error={hasFieldError(errors.email)}
                          clearable={false}
                        />
                        <FieldError
                          id={fieldErrorId('email')}
                          errors={getFieldErrors(errors.email)}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="userName"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="userName" className="mb-2">
                          이름
                        </FieldLabel>
                        <Input
                          {...field}
                          id="userName"
                          placeholder="초대할 구성원의 이름을 입력해 주세요."
                          error={hasFieldError(errors.userName)}
                          clearable={false}
                        />
                        <FieldError
                          id={fieldErrorId('userName')}
                          errors={getFieldErrors(errors.userName)}
                        />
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
                          placeholder="초대할 구성원의 휴대전화번호를 입력해 주세요."
                          error={hasFieldError(errors.mobileNo)}
                          value={field.value}
                          onChange={(v) => field.onChange(v)}
                          required
                          clearable={false}
                        />
                        <FieldError
                          id={fieldErrorId('mobileNo')}
                          errors={getFieldErrors(errors.mobileNo)}
                        />
                      </Field>
                    )}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center text-title-6">
                    권한 설정
                    <Tooltip className="ml-1">
                      <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                        <ul className="list-disc space-y-2 pl-4">
                          <li>
                            권한에 따라 아래와 같이 기능이 적용됩니다.
                            <ul className="mt-1 list-none">
                              <li>- 관리자 : 웹 어드민 전 메뉴 접속 가능</li>
                              <li>- 일반 : 웹 어드민 접속 불가 (행사 관리 앱만 접속 가능)</li>
                              <li>- 운영파트너 : 웹 어드민 내 초대받은 행사만 접속 가능</li>
                            </ul>
                          </li>
                          <li>
                            하위 조직/직급/직책 정보는 선택 정보이며 가입 후 구성원 관리에서 수정
                            가능합니다.
                          </li>
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Controller
                    name="userRole"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel id="invite-auth-label" className="mb-2">
                          권한
                        </FieldLabel>
                        <RadioCardGroup
                          aria-labelledby="invite-auth-label"
                          items={orgnzRoleOptions}
                          value={field.value}
                          onChange={field.onChange}
                          columns={3}
                          variant="text"
                        />
                        <FieldError
                          id={fieldErrorId('userRole')}
                          errors={getFieldErrors(errors.userRole)}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="orgnzNo"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="orgnzNo" className="mb-2">
                          조직
                        </FieldLabel>
                        <SelectBox
                          id="orgnzNo"
                          items={orgnzOptions}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="소속 조직을 선택해 주세요."
                          width="w-full"
                          error={hasFieldError(errors.orgnzNo)}
                        />
                        <FieldError
                          id={fieldErrorId('orgnzNo')}
                          errors={getFieldErrors(errors.orgnzNo)}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="officePosition"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="officePosition" className="mb-2">
                          직급
                        </FieldLabel>
                        <SelectBox
                          id="officePosition"
                          items={jobOptions}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="직급을 선택해 주세요."
                          width="w-full"
                          error={hasFieldError(errors.officePosition)}
                        />
                        <FieldError
                          id={fieldErrorId('officePosition')}
                          errors={getFieldErrors(errors.officePosition)}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="officeDuty"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="officeDuty" className="mb-2">
                          직책
                        </FieldLabel>
                        <SelectBox
                          id="officeDuty"
                          items={jobTitleOptions}
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="직책을 선택해 주세요."
                          width="w-full"
                          error={hasFieldError(errors.officeDuty)}
                        />
                        <FieldError
                          id={fieldErrorId('officeDuty')}
                          errors={getFieldErrors(errors.officeDuty)}
                        />
                      </Field>
                    )}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <div className="mb-2 flex items-center text-title-6">
                    행사 초대 (선택)
                    <Tooltip className="ml-1">
                      <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                        <ul className="list-disc space-y-2 pl-4">
                          <li>구성원 회원가입과 함께 행사를 초대할 수 있습니다.</li>
                          <li>
                            행사 권한
                            <ul className="mt-1 list-none">
                              <li>
                                - 행사 운영자 : 행사를 운영하는 스탭으로 행사 내 전체 일정 조회 가능
                              </li>
                              <li>
                                - 참가자 : 행사 초대 수락 시, 본인이 참가하는 일정만 조회 가능
                              </li>
                            </ul>
                          </li>
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Controller
                    name="eventTitle"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="eventTitle" className="mb-2">
                          초대 행사
                        </FieldLabel>
                        <div className="flex gap-2">
                          <Input
                            {...field}
                            id="eventTitle"
                            placeholder="초대할 행사를 선택해 주세요."
                            className="truncate"
                            disabled
                          />
                          <Button
                            type="button"
                            variant={hasSelectedEvent ? 'common' : 'secondary'}
                            size="lg"
                            className="w-[120px] shrink-0"
                            onClick={hasSelectedEvent ? onClearSelectEvent : onOpenSelectEvent}
                          >
                            {hasSelectedEvent ? '선택 취소' : '선택'}
                          </Button>
                        </div>
                      </Field>
                    )}
                  />
                  <Controller
                    name="eventRole"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel id="invite-event-auth-label" className="mb-2">
                          행사 권한
                        </FieldLabel>
                        <RadioCardGroup
                          aria-labelledby="invite-event-auth-label"
                          items={eventRoleOptions}
                          value={field.value}
                          onChange={field.onChange}
                          columns={2}
                          className="mt-1"
                          variant="text"
                          disabled={!hasSelectedEvent}
                        />
                        <FieldError
                          id={fieldErrorId('eventRole')}
                          errors={getFieldErrors(errors.eventRole)}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    name="eventNickname"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="eventNickname" className="mb-2">
                          [선택] 참가자명(별명)
                        </FieldLabel>
                        <Input
                          {...field}
                          id="eventNickname"
                          placeholder="행사참가명을 입력해 주세요."
                          disabled={!hasSelectedEvent}
                          clearable={false}
                        />
                        <ul className="mt-3 list-disc pl-4 text-body-5 text-gray-2">
                          <li>
                            행사에서 사용할 별도 이름이 있는 경우에만 입력해 주세요.
                            <br />
                            (예 : 동명이인이 있을 경우 )
                          </li>
                        </ul>
                      </Field>
                    )}
                  />
                </div>
              </form>
            </FormProvider>
          </div>
        </TabsContent>
        <TabsContent value="package">
          <div className="pb-3 pt-10">
            <div className="mb-2 flex justify-between">
              <span className="text-body-1">엑셀 파일 업로드</span>
              <Button
                type="button"
                variant="border"
                size="sm"
                onClick={handleDownloadTemplate}
                disabled={isDownloadingTemplate}
              >
                {isDownloadingTemplate ? '다운로드 중...' : '양식 다운로드'}
              </Button>
            </div>
            <FileUpload
              accept=".xlsx"
              disabled={isUploadingBulkInvite}
              displayInvalidSelection
              validateFile={validateXlsxFile}
              onValidateFail={setBulkUploadFormatError}
              onFilesChange={(files) => {
                if (files.length === 0) setBulkUploadFormatError(null)
                setSelectedBulkFile(files[0] ?? null)
              }}
              onChange={() => setBulkUploadFormatError(null)}
            />
            {bulkUploadFormatError ? (
              <p className="mt-2 block text-body-5 leading-normal text-red-600" role="alert">
                {bulkUploadFormatError}
              </p>
            ) : null}
            <ul className="mt-6 text-body-5 text-gray-2">
              <li className="flex items-center gap-2">
                <span className="inline-block h-1 w-1 rounded-full bg-point-gray" />
                1회 업로드 시 최대 5,000명까지 한 번에 초대 가능합니다.
              </li>
              <li className="mt-2 flex items-center gap-2">
                <span className="inline-block h-1 w-1 rounded-full bg-point-gray" />
                제공된 엑셀 양식 내 서식에 맞춰 내용을 작성 후 업로드 해주세요.
              </li>
            </ul>
          </div>
        </TabsContent>
      </Tabs>
    </Popup>
  )
}

InviteMemberPopup.displayName = 'InviteMemberPopup'
