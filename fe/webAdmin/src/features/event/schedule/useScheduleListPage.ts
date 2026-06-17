import { useState } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useCancelSchedule } from '@/features/event/schedule/list/useCancelSchedule'
import { useDeleteSchedule } from '@/features/event/schedule/list/useDeleteSchedule'
import { useFullParticipation } from '@/features/event/schedule/list/useFullParticipation'
import { useScheduleDashboard } from '@/features/event/schedule/list/useScheduleDashboard'
import { useScheduleListByDate } from '@/features/event/schedule/list/useScheduleListByDate'
import { useScheduleListModals } from '@/features/event/schedule/list/useScheduleListModals'
import { useScheduleListSelection } from '@/features/event/schedule/list/useScheduleListSelection'
import { useCancelOptionScheduleItem } from '@/features/event/schedule/option-schedule/useCancelOptionScheduleItem'
import { useDeleteOptionScheduleItem } from '@/features/event/schedule/option-schedule/useDeleteOptionScheduleItem'
import { useDeleteOptionScheduleSet } from '@/features/event/schedule/option-schedule/useDeleteOptionScheduleSet'
import { useScheduleShare } from '@/features/event/schedule/share/useScheduleShare'
import { formatDate } from '@/shared/lib/format'

export const useScheduleListPage = () => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { data: dashboard } = useScheduleDashboard()
  const isShared = dashboard?.scheduleShareYn === 'Y'
  const sharedDate = dashboard?.scheduleSharedAt
    ? formatDate.datetime(dashboard.scheduleSharedAt)
    : null
  const [showCanceledSchedules, setShowCanceledSchedules] = useState(false)
  const { selectedByDate, setSelectedByDate, toggleSchedule } = useScheduleListSelection()
  const { data: scheduleDates = [] } = useScheduleListByDate(showCanceledSchedules)

  const {
    modal,
    closeModal,
    handleOpenOptionScheduleSet,
    handleAdminNoticeClick,
    handlePublicNoticeClick,
    handleParticipantInfoClick,
    handleAddSchedule,
    handleEditSchedule,
    handleAddOptionSchedule,
    handleOptionScheduleRecipientInfo,
  } = useScheduleListModals()

  const { handleDeleteSchedule } = useDeleteSchedule()
  const { handleCancelSchedule } = useCancelSchedule()
  const { handleDeleteOptionScheduleItem } = useDeleteOptionScheduleItem()
  const { handleCancelOptionScheduleItem } = useCancelOptionScheduleItem()
  const { handleDeleteOptionScheduleSet } = useDeleteOptionScheduleSet()
  const { handleFullParticipation } = useFullParticipation()
  const { handleShare, isSharing } = useScheduleShare()

  return {
    selectedEventCode,
    isShared,
    sharedDate,
    showCanceledSchedules,
    setShowCanceledSchedules,
    selectedByDate,
    setSelectedByDate,
    toggleSchedule,
    scheduleDates,
    modal,
    closeModal,
    handleOpenOptionScheduleSet,
    handleAdminNoticeClick,
    handlePublicNoticeClick,
    handleParticipantInfoClick,
    handleAddSchedule,
    handleEditSchedule,
    handleAddOptionSchedule,
    handleOptionScheduleRecipientInfo,
    handleDeleteSchedule,
    handleCancelSchedule,
    handleDeleteOptionScheduleItem,
    handleCancelOptionScheduleItem,
    handleDeleteOptionScheduleSet,
    handleFullParticipation,
    handleShare,
    isSharing,
  }
}
