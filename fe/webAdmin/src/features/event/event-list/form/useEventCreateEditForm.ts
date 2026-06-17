import { zodResolver } from '@hookform/resolvers/zod'
import type { EventDetailItem, InsertEventRequest } from '@repo/api/event'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useForm, useFormState } from 'react-hook-form'

import type { EventRow } from '@/entities/event/ui/EventListColumns'
import { useAlert } from '@/shared/hooks/useAlert'
import { formatDate } from '@/shared/lib/format'
import { MSG } from '@/shared/messages/ko'

import {
  buildDefaultEventCreateEditFormValues,
  type EventCreateEditFormValues,
  makeEventCreateEditSchema,
} from './eventCreateEditSchema'
import { useInsertEvent } from './useInsertEvent'
import { type UpdateEventMutationInput, useUpdateEvent } from './useUpdateEvent'

interface UseEventCreateEditFormParams {
  open: boolean
  editingEvent: EventRow | null
  editingEventDetail: EventDetailItem | undefined
  onSuccess: () => void
}

const buildHydrateValues = (detail: EventDetailItem): EventCreateEditFormValues => ({
  eventTitle: detail.eventTitle,
  startDate: formatDate.parseYYYYMMDD(detail.startDate),
  endDate: formatDate.parseYYYYMMDD(detail.endDate),
  eventDeadlineDate: detail.eventDeadlineDate
    ? formatDate.parseYYYYMMDD(detail.eventDeadlineDate)
    : undefined,
  collectUniform: detail.uniformCollectYn === 'Y',
  eventLocation: detail.eventLocation ?? '',
  placeId: detail.placeId ?? undefined,
  placeLatitude: detail.placeLatitude ?? 0,
  placeLongitude: detail.placeLongitude ?? 0,
  country: '',
  areaLevel1: '',
  eventDescription: detail.eventDescription ?? '',
  staffContactList:
    detail.staffContactList.length > 0
      ? detail.staffContactList.map((s) => ({
          contactName: s.contactName,
          contactNumber: s.contactNumber,
          ...(s.messengerId ? { messengerId: s.messengerId } : {}),
        }))
      : [{ contactName: '', contactNumber: '' }],
})

const buildPartialValuesFromGridRow = (row: EventRow): EventCreateEditFormValues => ({
  ...buildDefaultEventCreateEditFormValues(),
  eventTitle: row.eventTitle,
  eventLocation: row.eventLocation ?? '',
  startDate: formatDate.parseYYYYMMDD(row.startDate),
  endDate: formatDate.parseYYYYMMDD(row.endDate),
})

export const useEventCreateEditForm = ({
  open,
  editingEvent,
  editingEventDetail,
  onSuccess,
}: UseEventCreateEditFormParams) => {
  const { alert } = useAlert()
  const isCreate = editingEvent == null

  const schema = useMemo(() => makeEventCreateEditSchema(isCreate), [isCreate])
  const resolver = useMemo(() => zodResolver(schema), [schema])

  const form = useForm<EventCreateEditFormValues>({
    resolver,
    defaultValues: buildDefaultEventCreateEditFormValues(),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const fullHydratedForCodeRef = useRef<string | null>(null)
  const partialHydrateKeyRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open) {
      fullHydratedForCodeRef.current = null
      partialHydrateKeyRef.current = null
      form.reset(buildDefaultEventCreateEditFormValues())
      return
    }

    if (!editingEvent) {
      fullHydratedForCodeRef.current = null
      partialHydrateKeyRef.current = null
      form.reset(buildDefaultEventCreateEditFormValues())
      return
    }

    const eventCode = editingEvent.eventCode
    const detailOk = editingEventDetail != null && editingEventDetail.eventCode === eventCode

    if (detailOk) {
      if (fullHydratedForCodeRef.current !== eventCode) {
        fullHydratedForCodeRef.current = eventCode
        partialHydrateKeyRef.current = null
        form.reset(buildHydrateValues(editingEventDetail!), { keepDefaultValues: false })
        void form.trigger()
      }
      return
    }

    if (partialHydrateKeyRef.current !== eventCode) {
      partialHydrateKeyRef.current = eventCode
      form.reset(buildPartialValuesFromGridRow(editingEvent), { keepDefaultValues: false })
      void form.trigger()
    }
  }, [open, editingEvent, editingEventDetail, form])

  const { isDirty } = useFormState({ control: form.control })

  const insertMutation = useInsertEvent()
  const updateMutation = useUpdateEvent()

  const handleSubmit = form.handleSubmit(async (data) => {
    const startDate = formatDate.toYYYYMMDD(data.startDate)
    const endDate = formatDate.toYYYYMMDD(data.endDate)
    const eventDeadlineDate = formatDate.toYYYYMMDD(data.eventDeadlineDate)

    const normalizedStaffContactList = data.staffContactList
      .map((staff) => ({
        contactName: staff.contactName.trim(),
        contactNumber: staff.contactNumber.trim(),
        ...(staff.messengerId?.trim() ? { messengerId: staff.messengerId.trim() } : {}),
      }))
      .filter((staff) => staff.contactName.length > 0 && staff.contactNumber.length > 0)

    const normalizedNoticeContent = data.eventDescription.trim()

    if (!editingEvent) {
      const payload: InsertEventRequest = {
        eventTitle: data.eventTitle.trim(),
        startDate,
        endDate,
        eventLocation: data.eventLocation.trim(),
        placeLatitude: data.placeLatitude,
        placeLongitude: data.placeLongitude,
        ...(data.country ? { country: data.country.trim() } : {}),
        ...(data.areaLevel1 ? { areaLevel1: data.areaLevel1.trim() } : {}),
        uniformCollectYn: data.collectUniform ? 'Y' : 'N',
        eventDeadlineDate: eventDeadlineDate || '',
        staffContactList: normalizedStaffContactList,
        ...(normalizedNoticeContent ? { eventDescription: normalizedNoticeContent } : {}),
        ...(data.placeId ? { placeId: data.placeId } : {}),
      }
      try {
        await insertMutation.mutateAsync(payload)
        onSuccess()
      } catch {
        // mutation global onError
      }
      return
    }

    const previousStartDate = editingEventDetail?.startDate
    const previousEndDate = editingEventDetail?.endDate

    const hasDateChanged =
      previousStartDate != null &&
      previousEndDate != null &&
      (previousStartDate !== startDate || previousEndDate !== endDate)
    if (hasDateChanged) {
      const ok = await alert.confirm({
        title: MSG.eventList.periodChangeDeleteTitle,
        description: MSG.eventList.periodChangeDeleteConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
    }

    const payload: UpdateEventMutationInput = {
      eventCode: editingEvent.eventCode,
      eventTitle: data.eventTitle.trim(),
      startDate,
      endDate,
      eventLocation: data.eventLocation.trim(),
      uniformCollectYn: data.collectUniform ? 'Y' : 'N',
      placeLatitude: data.placeLatitude,
      placeLongitude: data.placeLongitude,
      eventDeadlineDate: eventDeadlineDate || '',
      staffContactList: normalizedStaffContactList,
      ...(data.placeId ? { placeId: data.placeId } : {}),
      ...(normalizedNoticeContent ? { eventDescription: normalizedNoticeContent } : {}),
      previousStartDate,
      previousEndDate,
    }

    try {
      await updateMutation.mutateAsync(payload)
      onSuccess()
    } catch {
      // mutation global onError
    }
  })

  const handleCancel = useCallback(async (): Promise<boolean | void> => {
    const awaitingDetail = editingEvent != null && editingEventDetail == null
    if (!awaitingDetail && !isDirty) {
      onSuccess()
      return
    }

    const ok = await alert.confirm({
      description: MSG.common.discardUnsavedConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return false
    onSuccess()
  }, [alert, editingEvent, editingEventDetail, isDirty, onSuccess])

  return {
    form,
    isCreate,
    handleSubmit,
    handleCancel,
    isPending: insertMutation.isPending || updateMutation.isPending,
  }
}
