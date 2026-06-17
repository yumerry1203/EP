import { Info, Plus } from 'lucide-react'
import { Controller, FormProvider } from 'react-hook-form'

import { DatePicker } from '@/shared/components/date-picker'
import { SortableList } from '@/shared/components/sortable-list'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

import { SelectEvent } from '../SelectEvent'
import { ParticipantInviteModal } from './invite/ui/popup/ParticipantInviteModal'
import { UNIFORM_CATEGORY_NAME_MAX } from './uniform/uniformSettingSchema'
import { UnsignedParticipantModal } from './unsigned/ui/popup/UnsignedParticipantModal'
import { useMemberManageUi } from './useMemberManageUi'

export const MemberManage = () => {
  const {
    selectedEventCode,
    uniformSettings,
    isSavingUniform,
    openUniformSettingPopup,
    setUniformSettingPopup,
    openParticipantInvitePopup,
    setParticipantInvitePopup,
    openUnsignedParticipantPopup,
    setUnsignedParticipantPopup,
    uniformSettingForm,
    uniformDeadlineMinDate,
    handleOpenUniformSetting,
    handleAddOption,
    handleSaveUniform,
    handleUniformSettingCancel,
    totalOperator,
    totalParticipant,
    canShowUniformSettingButton,
    canSaveUniform,
    statusRows,
  } = useMemberManageUi()

  const { control, formState } = uniformSettingForm
  const { errors } = formState
  const deadlineOption = uniformSettingForm.watch('deadlineOption')

  return (
    <div>
      {/* 헤더 섹션 */}
      <div className="flex justify-between items-center">
        <SelectEvent />
        <div className="flex gap-2">
          <Button
            variant="common"
            size="lg"
            disabled={!selectedEventCode}
            onClick={() => setUnsignedParticipantPopup(true)}
          >
            미가입자 확인
          </Button>
          {canShowUniformSettingButton && (
            <Button
              variant="common"
              size="lg"
              onClick={handleOpenUniformSetting}
            >
              단체복 설정
            </Button>
          )}
          <Button
            variant="secondary"
            size="lg"
            disabled={!selectedEventCode}
            onClick={() => setParticipantInvitePopup(true)}
          >
            참가자 초대
          </Button>
        </div>
      </div>

      {/* 행사 인원 상태 보드 */}
      <div className="space-y-4 mt-[60px]">
        <div className="flex gap-4">
          <div className="flex gap-5 p-8 rounded-md bg-primary-10 w-[416px]">
            <img src="/images/common/icon_search_user.svg" alt="전체인원" className="w-12" />
            <div className="flex-1">
              <div className="text-title-8">전체</div>
              <div className="flex gap-4 justify-between items-center">
                <div className="flex flex-1 justify-between items-center text-body-4 text-gray-2">
                  운영자
                  <span className="text-body-1 text-gray-4">{totalOperator}</span>
                </div>
                <div className="w-px h-4 bg-input" />
                <div className="flex flex-1 justify-between items-center text-body-4 text-gray-2">
                  참가자
                  <span className="text-body-1 text-gray-4">{totalParticipant}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between px-8 py-6 rounded-md bg-primary-10 flex-1">
            {statusRows.map((status, index) => (
              <div
                key={status.id}
                className={cn(
                  'flex-1',
                  index < statusRows.length - 1 && 'border-r border-input mr-6 pr-6'
                )}
              >
                <div className="py-2">
                  <div className="text-body-3">{status.label}</div>
                  <div className="flex gap-4 justify-between items-center mt-2">
                    <div className="flex flex-1 justify-between items-center text-body-4 text-gray-2">
                      운영자<span className="text-body-1 text-gray-4">{status.admin}</span>
                    </div>
                    <div className="w-px h-4 bg-input" />
                    <div className="flex flex-1 justify-between items-center text-body-4 text-gray-2">
                      참가자<span className="text-body-1 text-gray-4">{status.user}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <UnsignedParticipantModal
        open={openUnsignedParticipantPopup}
        onOpenChange={setUnsignedParticipantPopup}
        eventCode={selectedEventCode}
      />

      <ParticipantInviteModal
        open={openParticipantInvitePopup}
        onOpenChange={setParticipantInvitePopup}
        eventCode={selectedEventCode ?? ''}
      />

      {/* 행사 단체복 설정 팝업 */}

      <Popup
        open={openUniformSettingPopup}
        onOpenChange={setUniformSettingPopup}
        title="행사 단체복 설정"
        size="sm"
        cancelText="취소"
        confirmText={uniformSettings?.uniformCategoryName ? '수정' : '등록'}
        onConfirm={() => void handleSaveUniform()}
        onCancel={handleUniformSettingCancel}
        confirmDisabled={isSavingUniform || !canSaveUniform}
      >
        <FormProvider {...uniformSettingForm}>
          <form className="flex flex-col" noValidate onSubmit={(e) => e.preventDefault()}>
            <div className="flex items-center gap-1 text-body-1">
              단체복
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 cursor-help text-gray-2" aria-label="안내" />
                </TooltipTrigger>
                <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                  <ul className="list-disc pl-4 space-y-2">
                    <li>사이즈 옵션 세트를 설정해 주세요.</li>
                    <li>단체복 입력 마감일은 행사 초대 마감일과 동일한 날짜로 적용됩니다.</li>
                  </ul>
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="flex flex-col gap-4 mt-6">
              <div>
                <div className="text-body-1 mb-2">명칭</div>
                <Controller
                  control={control}
                  name="uniformCategoryName"
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        id="uniform-category-name"
                        type="text"
                        maxLength={UNIFORM_CATEGORY_NAME_MAX}
                        placeholder={`예시) 티셔츠 (최대 ${UNIFORM_CATEGORY_NAME_MAX}자)`}
                        error={hasFieldError(errors.uniformCategoryName)}
                        aria-invalid={hasFieldError(errors.uniformCategoryName)}
                        aria-describedby={fieldErrorId(
                          'uniformCategoryName',
                          hasFieldError(errors.uniformCategoryName)
                        )}
                      />
                      <FieldError
                        id={fieldErrorId('uniformCategoryName')}
                        className="mt-1 text-body-5"
                        errors={getFieldErrors(errors.uniformCategoryName)}
                      />
                    </>
                  )}
                />
              </div>
              <div>
                <div className="flex items-end justify-between text-body-1 mb-2">
                  옵션
                  <Button variant="secondary" size="default" onClick={handleAddOption}>
                    <Plus className="w-4 h-4 mr-1" />
                    옵션 추가
                  </Button>
                </div>
                <Controller
                  control={control}
                  name="optionItems"
                  render={({ field }) => (
                    <SortableList
                      items={field.value}
                      onChange={field.onChange}
                      placeholder={`예시) S 사이즈 (최대 ${UNIFORM_CATEGORY_NAME_MAX}자)`}
                      inputMaxLength={UNIFORM_CATEGORY_NAME_MAX}
                    />
                  )}
                />
              </div>
              <div>
                <div className="text-body-1 mb-2">등록/수정 마감 기간</div>
                <Controller
                  control={control}
                  name="deadlineOption"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value)
                        if (value === 'option1') {
                          uniformSettingForm.setValue('deadlineDate', undefined, {
                            shouldValidate: true,
                          })
                        }
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <RadioGroupItem value="option1" id="uniform-deadline-1" />
                        <label
                          htmlFor="uniform-deadline-1"
                          className="flex items-center gap-2 text-body-2 text-gray-3 cursor-pointer"
                        >
                          초대 마감일과 동일
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="w-4 h-4 cursor-help text-gray-2" aria-label="안내" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                              초대 마감일은 행사 인원관리 &gt; 참가자 초대 시 설정 가능합니다.
                            </TooltipContent>
                          </Tooltip>
                        </label>
                      </div>
                      <div className="flex items-center gap-2.5 mt-2">
                        <RadioGroupItem value="option2" id="uniform-deadline-2" />
                        <label
                          htmlFor="uniform-deadline-2"
                          className="flex items-center gap-2 text-body-2 text-gray-3 cursor-pointer"
                        >
                          날짜 설정
                        </label>
                      </div>
                    </RadioGroup>
                  )}
                />
                {deadlineOption === 'option2' && (
                  <div className="mt-2">
                    <Controller
                      control={control}
                      name="deadlineDate"
                      render={({ field }) => (
                        <>
                          <DatePicker
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            minDate={uniformDeadlineMinDate}
                            error={hasFieldError(errors.deadlineDate)}
                          />
                          <FieldError
                            id={fieldErrorId('deadlineDate')}
                            className="mt-1 text-body-5"
                            errors={getFieldErrors(errors.deadlineDate)}
                          />
                        </>
                      )}
                    />
                  </div>
                )}
              </div>
            </div>
          </form>
        </FormProvider>
      </Popup>
    </div>
  )
}

MemberManage.displayName = 'MemberManage'
