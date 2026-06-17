import type { PublicNoticeModalProps } from '@/features/event/schedule/types'

import { NoticeModal } from './NoticeModal'
export const PublicNoticeModal = ({ open, onOpenChange, schedule }: PublicNoticeModalProps) => {
  return (
    <NoticeModal
      open={open}
      onOpenChange={onOpenChange}
      title="전체 공지"
      noticeContent={schedule?.allNoticeContent}
    />
  )
}
PublicNoticeModal.displayName = 'PublicNoticeModal'
