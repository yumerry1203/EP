import { zodResolver } from '@hookform/resolvers/zod'
import { useCodeList } from '@repo/common-code'
import { startOfDay } from 'date-fns'
import { useCallback, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'

import { useGetEventParticipantDashboard } from '@/entities/event/member/useGetEventParticipantDashboard'
import { useGetEventUniformSetting } from '@/entities/event/member/useGetEventUniformSetting'
import { useEventSelectionStore } from '@/entities/event/store'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { useAlert } from '@/shared/hooks/useAlert'
import { formatDate } from '@/shared/lib/format'
import { MSG } from '@/shared/messages/ko'

import {
  buildDefaultUniformSettingFormValues,
  type UniformSettingFormValues,
  uniformSettingSchema,
} from './uniform/uniformSettingSchema'
import { useInsertUniformSetting } from './uniform/useInsertUniformSetting'

export const useMemberManageUi = () => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { data: selectedEventItem } = useGetEventDetail(selectedEventCode)

  const { data: dashboard } = useGetEventParticipantDashboard(selectedEventCode)
  const { data: uniformSettings } = useGetEventUniformSetting(
    selectedEventItem?.uniformCollectYn === 'Y' ? selectedEventCode : null
  )
  const { saveUniformSetting, isPending: isSavingUniform } = useInsertUniformSetting()
  const { alert } = useAlert()
  const { map: participationStatus } = useCodeList('PARTICIPATION_STATUS')

  const [openUniformSettingPopup, setUniformSettingPopup] = useState(false)
  const [openParticipantInvitePopup, setParticipantInvitePopup] = useState(false)
  const [openUnsignedParticipantPopup, setUnsignedParticipantPopup] = useState(false)

  const uniformDeadlineMinDate = useMemo(() => startOfDay(new Date()), [])

  const uniformSettingForm = useForm<UniformSettingFormValues>({
    resolver: zodResolver(uniformSettingSchema),
    defaultValues: buildDefaultUniformSettingFormValues(),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const optionItems = uniformSettingForm.watch('optionItems')
  const normalizedOptionCount = useMemo(
    () => optionItems.map((item) => item.value.trim()).filter(Boolean).length,
    [optionItems]
  )

  const handleOpenUniformSetting = useCallback(() => {
    const hasExistingUniform =
      !!uniformSettings &&
      ((uniformSettings.uniformCategoryName?.trim().length ?? 0) > 0 ||
        (uniformSettings.optionList?.length ?? 0) > 0 ||
        uniformSettings.uniformDeadlineSameYn === 'N' ||
        !!uniformSettings.uniformInputDeadlineDate)

    if (!hasExistingUniform) {
      uniformSettingForm.reset(buildDefaultUniformSettingFormValues())
      setUniformSettingPopup(true)
      return
    }

    const existingOptionItems = (uniformSettings.optionList ?? []).map((option, index) => ({
      id: String(option.uniformOptionNo ?? `${Date.now()}-${index}`),
      value: option.optionName ?? '',
      removable: index !== 0,
      uniformOptionNo: option.uniformOptionNo,
    }))

    uniformSettingForm.reset({
      uniformCategoryName: uniformSettings.uniformCategoryName ?? '',
      deadlineOption: uniformSettings.uniformDeadlineSameYn === 'N' ? 'option2' : 'option1',
      deadlineDate: formatDate.parseYYYYMMDD(uniformSettings.uniformInputDeadlineDate),
      optionItems:
        existingOptionItems.length > 0
          ? existingOptionItems
          : buildDefaultUniformSettingFormValues().optionItems,
    })
    setUniformSettingPopup(true)
  }, [uniformSettings, uniformSettingForm])

  const handleAddOption = useCallback(() => {
    const current = uniformSettingForm.getValues('optionItems')
    uniformSettingForm.setValue(
      'optionItems',
      [...current, { id: String(Date.now()), value: '' }],
      { shouldDirty: true }
    )
  }, [uniformSettingForm])

  const handleSaveUniform = uniformSettingForm.handleSubmit(async (data) => {
    if (!selectedEventCode) return

    const uniformCategoryName = data.uniformCategoryName.trim()
    const optionList = data.optionItems
      .filter((item) => Boolean(item.value.trim()))
      .slice(0, 100)
      .map((item) => ({
        optionName: item.value.trim(),
        ...(item.uniformOptionNo !== undefined && { uniformOptionNo: item.uniformOptionNo }),
      }))

    const uniformDeadlineSameYn = data.deadlineOption === 'option1' ? 'Y' : 'N'
    if (optionList.length === 0) return

    await saveUniformSetting({
      eventCode: selectedEventCode,
      uniformCategoryName,
      optionList,
      uniformDeadlineSameYn,
      ...(uniformDeadlineSameYn === 'N' &&
        data.deadlineDate && {
          uniformInputDeadlineDate: formatDate.toYYYYMMDD(data.deadlineDate),
        }),
    })
    setUniformSettingPopup(false)
  })

  const isDirty = uniformSettingForm.formState.isDirty

  const handleUniformSettingCancel = useCallback(async (): Promise<boolean | void> => {
    if (!isDirty) {
      setUniformSettingPopup(false)
      return
    }
    const ok = await alert.confirm({
      description: MSG.member.uniformDiscardConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return false
    setUniformSettingPopup(false)
  }, [alert, isDirty])

  const totalOperator = dashboard?.totalOperatorCount ?? 0
  const totalParticipant = dashboard?.totalParticipantCount ?? 0
  const canShowUniformSettingButton =
    !!selectedEventCode && selectedEventItem?.uniformCollectYn === 'Y'

  const canSaveUniform =
    uniformSettingForm.formState.isValid &&
    normalizedOptionCount > 0 &&
    normalizedOptionCount <= 100

  const statusRows = useMemo(
    () => [
      {
        id: 'waiting',
        label: participationStatus['W'] ?? '',
        admin: dashboard?.waitingOperatorCount ?? 0,
        user: dashboard?.waitingParticipantCount ?? 0,
      },
      {
        id: 'participating',
        label: participationStatus['P'] ?? '',
        admin: dashboard?.participatingOperatorCount ?? 0,
        user: dashboard?.participatingParticipantCount ?? 0,
      },
      {
        id: 'notParticipating',
        label: participationStatus['NP'] ?? '',
        admin: dashboard?.notParticipatingOperatorCount ?? 0,
        user: dashboard?.notParticipatingParticipantCount ?? 0,
      },
    ],
    [participationStatus, dashboard]
  )

  return {
    selectedEventCode,
    dashboard,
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
  }
}
