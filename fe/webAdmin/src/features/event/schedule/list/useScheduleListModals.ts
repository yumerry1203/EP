import { useCallback, useState } from 'react'

import type { Schedule, ScheduleDate, ScheduleModalState } from '@/features/event/schedule/types'

/**
 * ScheduleList 모달 상태 + 핸들러를 담당하는 훅
 * - ScheduleList 컴포넌트에서 모달 관련 책임을 분리
 * - 한 번에 하나의 모달만 열림 (discriminated union 패턴)
 */
export const useScheduleListModals = () => {
  const [modal, setModal] = useState<ScheduleModalState>(null)

  const closeModal = useCallback(() => setModal(null), [])

  const handleOpenOptionScheduleSet = useCallback(
    (selectedDate: ScheduleDate, optionScheduleNo?: number) =>
      setModal({ type: 'optionScheduleSet', selectedDate, optionScheduleNo }),
    []
  )

  const handleAdminNoticeClick = useCallback(
    (schedule: Schedule) => setModal({ type: 'adminNotice', schedule }),
    []
  )

  const handlePublicNoticeClick = useCallback(
    (schedule: Schedule) => setModal({ type: 'publicNotice', schedule }),
    []
  )

  const handleParticipantInfoClick = useCallback(
    (id: string, scheduleDate: ScheduleDate, fallback?: Schedule) => {
      const found = scheduleDate.schedules.find((s) => s.id === id) ?? fallback
      if (found) setModal({ type: 'participantInfo', schedule: found })
    },
    []
  )

  const handleAddSchedule = useCallback(
    (selectedDate: ScheduleDate) => setModal({ type: 'addSchedule', selectedDate }),
    []
  )

  const handleEditSchedule = useCallback(
    (schedule: Schedule, selectedDate: ScheduleDate) => {
      if (schedule.optionScheduleItemNo != null) {
        setModal({
          type: 'editOptionScheduleItem',
          optionScheduleItemNo: schedule.optionScheduleItemNo,
          selectedDate,
        })
        return
      }
      setModal({ type: 'editSchedule', schedule, selectedDate, rawItem: schedule._rawItem })
    },
    []
  )

  const handleAddOptionSchedule = useCallback(
    (selectedDate: ScheduleDate, optionScheduleNo: number, optionSetName?: string) =>
      setModal({ type: 'addOptionSchedule', selectedDate, optionScheduleNo, optionSetName }),
    []
  )

  const handleOptionScheduleRecipientInfo = useCallback(
    (schedule: Schedule) =>
      setModal({
        type: 'optionScheduleRecipientInfo',
        schedule,
        optionScheduleSetName: schedule.title,
      }),
    []
  )

  return {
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
  }
}
