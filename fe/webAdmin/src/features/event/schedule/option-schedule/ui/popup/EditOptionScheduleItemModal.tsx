import { zodResolver } from '@hookform/resolvers/zod'
import { useCodeList } from '@repo/common-code'
import { useLayoutEffect } from 'react'
import { useForm } from 'react-hook-form'

import {
  blockToItemDetail,
  createEmptyBlockFormValues,
  emptyBlockResolved,
  itemGetResponseToForm,
  OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT,
  optionScheduleItemFormSchema,
  type OptionScheduleItemFormValues,
} from '@/features/event/schedule/option-schedule/optionScheduleItemFormModel'
import { OptionScheduleItemFormBody } from '@/features/event/schedule/option-schedule/ui/OptionScheduleItemFormBody'
import { useGetOptionScheduleItem } from '@/features/event/schedule/option-schedule/useGetOptionScheduleItem'
import { useOptionScheduleItemBlocks } from '@/features/event/schedule/option-schedule/useOptionScheduleItemBlocks'
import { useUpdateOptionScheduleItem } from '@/features/event/schedule/option-schedule/useUpdateOptionScheduleItem'
import type { EditOptionScheduleItemModalProps } from '@/features/event/schedule/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { toYmd } from '@/shared/lib/format'
import { MSG } from '@/shared/messages/ko'
import { Popup } from '@/shared/ui/popup'

const EMPTY_DEFAULTS: OptionScheduleItemFormValues = {
  title: '',
  maxParticipants: '',
  unlimitedCapacity: false,
  blocks: [createEmptyBlockFormValues()],
}

export const EditOptionScheduleItemModal = ({
  open,
  onOpenChange,
  selectedDate,
  optionScheduleItemNo,
}: EditOptionScheduleItemModalProps) => {
  const { list: scheduleTypeOptions } = useCodeList('SCHEDULE_TYPE')
  const { alert } = useAlert()

  const form = useForm<OptionScheduleItemFormValues>({
    resolver: zodResolver(optionScheduleItemFormSchema),
    defaultValues: EMPTY_DEFAULTS,
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { fields, watchedBlocks, resolvedStates, setResolvedStates, addBlock, removeBlock } =
    useOptionScheduleItemBlocks(form)

  const { data, isLoading, isError } = useGetOptionScheduleItem(
    open ? optionScheduleItemNo : undefined,
    open && optionScheduleItemNo > 0
  )

  useLayoutEffect(() => {
    if (!open) return
    if (!data) {
      form.reset(EMPTY_DEFAULTS)
      setResolvedStates([emptyBlockResolved()])
      return
    }
    const f = itemGetResponseToForm(data)
    form.reset({
      title: f.title,
      maxParticipants: f.maxParticipants,
      unlimitedCapacity: f.unlimitedCapacity,
      blocks: f.blockValues,
    })
    setResolvedStates(f.resolvedStates)
    void form.trigger()
  }, [open, data, form, setResolvedStates])

  const { submitUpdate, isPending } = useUpdateOptionScheduleItem(async () => {
    await alert.success(MSG.schedule.updated)
    onOpenChange(false)
  })

  const handleSubmit = async () => {
    if (!selectedDate || optionScheduleItemNo < 1 || !data) return
    const eventDate = toYmd(selectedDate.id)
    if (!/^\d{8}$/.test(eventDate)) return
    const values = form.getValues()
    const maxParticipantCount = values.unlimitedCapacity
      ? OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT
      : Number(values.maxParticipants.trim())
    const detailList = values.blocks.map((block, i) =>
      blockToItemDetail(block, resolvedStates[i] ?? emptyBlockResolved(), eventDate)
    )
    await submitUpdate({
      optionScheduleItemNo,
      itemName: values.title.trim(),
      maxParticipantCount,
      detailList,
    })
  }

  const handleCancel = async () => {
    if (!form.formState.isDirty) {
      onOpenChange(false)
      return
    }
    const ok = await alert.confirm({
      description: MSG.common.discardUnsavedConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return false
    onOpenChange(false)
  }

  const canSubmit = form.formState.isValid && !isLoading && !isError && data != null && !isPending

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="[투어 옵션 일정] 옵션 수정"
      size="md"
      cancelText="취소"
      confirmText="저장"
      onCancel={handleCancel}
      onConfirm={handleSubmit}
      confirmDisabled={!canSubmit}
    >
      <OptionScheduleItemFormBody
        form={form}
        fields={fields}
        watchedBlocks={watchedBlocks}
        setResolvedStates={setResolvedStates}
        scheduleTypeOptions={scheduleTypeOptions}
        selectedDate={selectedDate}
        onAddBlock={addBlock}
        onRemoveBlock={removeBlock}
        idPrefix="edit-option-item"
        disabled={isLoading}
        autoResolveFromValue
        showLoadingIndicator={isLoading}
      />
    </Popup>
  )
}
EditOptionScheduleItemModal.displayName = 'EditOptionScheduleItemModal'
