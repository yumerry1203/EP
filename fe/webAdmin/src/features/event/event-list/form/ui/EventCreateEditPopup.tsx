import { FormProvider } from 'react-hook-form'

import type { EventRow } from '@/entities/event/ui/EventListColumns'
import { Popup } from '@/shared/ui/popup'

import { useEditingEventDetail } from '../useEditingEventDetail'
import { useEventCreateEditForm } from '../useEventCreateEditForm'
import { EventCreateEditForm } from './EventCreateEditForm'

interface EventCreateEditPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 수정 모드일 때 그리드 행, 등록 모드면 null */
  editingEvent: EventRow | null
}

export const EventCreateEditPopup = ({
  open,
  onOpenChange,
  editingEvent,
}: EventCreateEditPopupProps) => {
  const { data: editingEventDetail } = useEditingEventDetail(
    editingEvent?.eventCode,
    open,
  )

  const { form, isCreate, handleSubmit, handleCancel, isPending } = useEventCreateEditForm({
    open,
    editingEvent,
    editingEventDetail,
    onSuccess: () => onOpenChange(false),
  })

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title={isCreate ? '행사 정보 등록' : '행사 정보 수정'}
      size="md"
      cancelText="취소"
      confirmText={isCreate ? '등록' : '수정'}
      onCancel={handleCancel}
      onConfirm={handleSubmit}
      confirmDisabled={!form.formState.isValid || isPending}
    >
      <FormProvider {...form}>
        <EventCreateEditForm autoResolveLocationFromValue={!isCreate} />
      </FormProvider>
    </Popup>
  )
}

EventCreateEditPopup.displayName = 'EventCreateEditPopup'
