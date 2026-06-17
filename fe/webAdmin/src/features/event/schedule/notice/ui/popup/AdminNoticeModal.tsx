import type { AdminNoticeModalProps } from '@/features/event/schedule/types'

import { NoticeModal } from './NoticeModal'
export const AdminNoticeModal = ({ open, onOpenChange, schedule }: AdminNoticeModalProps) => {
  return (
    <NoticeModal
      open={open}
      onOpenChange={onOpenChange}
      title="운영자 공지"
      noticeContent={schedule?.operatorNoticeContent}
    />
  )
}
AdminNoticeModal.displayName = 'AdminNoticeModal'
