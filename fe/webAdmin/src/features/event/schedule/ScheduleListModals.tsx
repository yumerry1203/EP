import { ScheduleFormModal } from '@/features/event/schedule/form/ui/popup/ScheduleFormModal'
import { AdminNoticeModal } from '@/features/event/schedule/notice/ui/popup/AdminNoticeModal'
import { PublicNoticeModal } from '@/features/event/schedule/notice/ui/popup/PublicNoticeModal'
import { OptionScheduleTargetModal } from '@/features/event/schedule/option-schedule/OptionScheduleTargetModal'
import { AddOptionScheduleModal } from '@/features/event/schedule/option-schedule/ui/popup/AddOptionScheduleModal'
import { EditOptionScheduleItemModal } from '@/features/event/schedule/option-schedule/ui/popup/EditOptionScheduleItemModal'
import { OptionScheduleSetModal } from '@/features/event/schedule/option-schedule/ui/popup/OptionScheduleSetModal'
import { ParticipantInfoModal } from '@/features/event/schedule/participant/ui/popup/ParticipantInfoModal'
import type { ScheduleModalState } from '@/features/event/schedule/types'

const ICON_CALENDAR = (
  <img src="/images/icons/icon_calendar_circle.svg" className="h-6 w-6" alt="" />
)
const ICON_PEOPLE = (
  <img src="/images/icons/icon_people_circle.svg" className="h-6 w-6" alt="" />
)

type Props = {
  modal: ScheduleModalState
  closeModal: () => void
}

export const ScheduleListModals = ({ modal, closeModal }: Props) => {
  return (
    <>
      <OptionScheduleSetModal
        open={modal?.type === 'optionScheduleSet'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        selectedDate={modal?.type === 'optionScheduleSet' ? modal.selectedDate : undefined}
        optionScheduleNo={
          modal?.type === 'optionScheduleSet' ? modal.optionScheduleNo : undefined
        }
      />
      <AdminNoticeModal
        open={modal?.type === 'adminNotice'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        schedule={modal?.type === 'adminNotice' ? modal.schedule : undefined}
      />
      <PublicNoticeModal
        open={modal?.type === 'publicNotice'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        schedule={modal?.type === 'publicNotice' ? modal.schedule : undefined}
      />
      <ScheduleFormModal
        key={
          modal?.type === 'editSchedule'
            ? `edit-${modal.schedule.scheduleCode ?? modal.schedule.id}`
            : 'add'
        }
        open={modal?.type === 'addSchedule' || modal?.type === 'editSchedule'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        selectedDate={
          modal?.type === 'addSchedule' || modal?.type === 'editSchedule'
            ? modal.selectedDate
            : undefined
        }
        initialData={modal?.type === 'editSchedule' ? modal.rawItem : undefined}
      />
      <AddOptionScheduleModal
        open={modal?.type === 'addOptionSchedule'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        selectedDate={modal?.type === 'addOptionSchedule' ? modal.selectedDate : undefined}
        optionScheduleNo={modal?.type === 'addOptionSchedule' ? modal.optionScheduleNo : 0}
        optionSetName={modal?.type === 'addOptionSchedule' ? modal.optionSetName : undefined}
      />
      <EditOptionScheduleItemModal
        open={modal?.type === 'editOptionScheduleItem'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        selectedDate={modal?.type === 'editOptionScheduleItem' ? modal.selectedDate : undefined}
        optionScheduleItemNo={
          modal?.type === 'editOptionScheduleItem' ? modal.optionScheduleItemNo : 0
        }
      />
      <ParticipantInfoModal
        open={modal?.type === 'participantInfo'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        schedule={modal?.type === 'participantInfo' ? modal.schedule : undefined}
      />
      <OptionScheduleTargetModal
        open={modal?.type === 'optionScheduleRecipientInfo'}
        onOpenChange={(isOpen) => !isOpen && closeModal()}
        title="옵션일정 세트 접수 대상자 정보"
        confirmText="수정"
        hasTabs={false}
        optionScheduleNo={
          modal?.type === 'optionScheduleRecipientInfo'
            ? modal.schedule.sourceOptionSet?.optionScheduleNo
            : undefined
        }
        optionScheduleCode={
          modal?.type === 'optionScheduleRecipientInfo' ? modal.schedule.scheduleCode : undefined
        }
        headerItems={[
          {
            icon: ICON_CALENDAR,
            title: '옵션일정 세트명',
            value:
              modal?.type === 'optionScheduleRecipientInfo' ? modal.optionScheduleSetName : '-',
          },
          {
            icon: ICON_PEOPLE,
            title: '접수 대상자',
            value:
              modal?.type === 'optionScheduleRecipientInfo'
                ? `${modal.schedule.participantsCount}명`
                : '-',
          },
        ]}
      />
    </>
  )
}
ScheduleListModals.displayName = 'ScheduleListModals'
