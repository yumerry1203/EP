import { zodResolver } from '@hookform/resolvers/zod'
import { useCodeList } from '@repo/common-code'
import { useLayoutEffect } from 'react'
import { useForm } from 'react-hook-form'

import {
  blockToItemDetail,
  createEmptyBlockFormValues,
  emptyBlockResolved,
  OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT,
  optionScheduleItemFormSchema,
  type OptionScheduleItemFormValues,
} from '@/features/event/schedule/option-schedule/optionScheduleItemFormModel'
import { OptionScheduleItemFormBody } from '@/features/event/schedule/option-schedule/ui/OptionScheduleItemFormBody'
import { useInsertOptionScheduleItem } from '@/features/event/schedule/option-schedule/useInsertOptionScheduleItem'
import { useOptionScheduleItemBlocks } from '@/features/event/schedule/option-schedule/useOptionScheduleItemBlocks'
import type { AddOptionScheduleModalProps } from '@/features/event/schedule/types'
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

export const AddOptionScheduleModal = ({
  open,
  onOpenChange,
  selectedDate,
  optionScheduleNo,
  optionSetName,
}: AddOptionScheduleModalProps) => {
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

  useLayoutEffect(() => {
    if (!open) return
    form.reset(EMPTY_DEFAULTS)
    setResolvedStates([emptyBlockResolved()])
  }, [open, form, setResolvedStates])

  const { submitCreate, isPending } = useInsertOptionScheduleItem(async () => {
    await alert.success(MSG.schedule.registered)
    onOpenChange(false)
  })

  const handleSubmit = async () => {
    if (!selectedDate || optionScheduleNo < 1) return
    const eventDate = toYmd(selectedDate.id)
    if (!/^\d{8}$/.test(eventDate)) return
    const values = form.getValues()
    const maxParticipantCount = values.unlimitedCapacity
      ? OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT
      : Number(values.maxParticipants.trim())
    const detailList = values.blocks.map((block, i) =>
      blockToItemDetail(block, resolvedStates[i] ?? emptyBlockResolved(), eventDate)
    )
    await submitCreate({
      optionScheduleNo,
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

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title={optionSetName ? `[${optionSetName}] 옵션 추가` : '옵션 추가'}
      size="md"
      cancelText="취소"
      confirmText="등록"
      onCancel={handleCancel}
      onConfirm={handleSubmit}
      confirmDisabled={!form.formState.isValid || isPending}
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
        idPrefix="add-option-item"
        hideFirstBlockRemove
      />
    </Popup>
  )
}
AddOptionScheduleModal.displayName = 'AddOptionScheduleModal'
