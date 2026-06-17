import { Popup } from '@/shared/ui/popup'
interface NoticeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** 현재 공지 내용 (operatorNoticeContent 또는 allNoticeContent) */
  noticeContent?: string | null
}

/**
 * 일정 공지 뷰어 모달
 *
 * NOTE: 서버 공지 CRUD 엔드포인트가 제거되어 읽기 전용으로 변경됨.
 * 공지 수정은 일정 수정(updateEventSchedule) 시 operatorNoticeContent/allNoticeContent 필드를 통해 이루어짐.
 */
export const NoticeModal = ({ open, onOpenChange, title, noticeContent }: NoticeModalProps) => {
  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      confirmText="닫기"
      onConfirm={() => onOpenChange(false)}
    >
      <div className="mr-12 min-h-[8rem] pb-4">
        {noticeContent ? (
          <p className="whitespace-pre-wrap text-body-2 text-foreground">{noticeContent}</p>
        ) : (
          <p className="text-body-2 text-gray-1">등록된 공지가 없습니다.</p>
        )}
      </div>
    </Popup>
  )
}
NoticeModal.displayName = 'NoticeModal'
