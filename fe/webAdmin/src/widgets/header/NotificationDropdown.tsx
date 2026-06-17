import type { NotificationListItemDto as Notification } from '@repo/api/notification'
import { format, parse } from 'date-fns'
import { memo, useCallback, useEffect, useState } from 'react'

import { useNotifications } from '@/entities/notification/useNotifications'
import { useNotificationActions } from '@/features/notification/useNotificationActions'
import { cn } from '@/shared/lib/utils'
import { NotificationCalendarIcon, NotificationEnvelopeIcon, NotificationUserIcon } from '@/shared/ui/icons'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

interface NotificationDropdownProps {
  children: React.ReactNode
  onUnreadCountChange?: (count: number) => void
  /** 알림 팝업 열림 여부 (트리거 활성 표시 등) */
  onOpenChange?: (open: boolean) => void
}

interface NotificationItemCardProps {
  notification: Notification
  onClick: (notificationNo: number) => void
}

/** NOTIFICATION_TYPE codeId 기준 아이콘 분기 — 공통코드 codeName 변경에 영향받지 않도록 codeId 직접 비교 */
const getIcon = (notificationType: string) => {
  if (notificationType === 'EV') return <NotificationCalendarIcon className="w-7 h-7" />
  if (notificationType === 'ME' || notificationType === 'AS') return <NotificationUserIcon className="w-7 h-7" />
  return <NotificationEnvelopeIcon className="w-7 h-7" />
}

/** 서버 `regAt: YYYYMMDDHH24MISS` → 'yyyy.MM.dd HH:mm:ss' */
const formatRegAt = (regAt: string): string => {
  const d = parse(regAt, 'yyyyMMddHHmmss', new Date())
  if (Number.isNaN(d.getTime())) return ''
  return format(d, 'yyyy.MM.dd HH:mm:ss')
}

const NotificationItemCard = memo(({ notification, onClick }: NotificationItemCardProps) => {
  const isRead = notification.readYn === 'Y'
  const handleClick = () => {
    if (!isRead) onClick(notification.notificationNo)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="flex items-start gap-3 p-5 w-full text-left cursor-pointer transition-colors bg-white rounded-md"
    >
      <div
        className={cn(
          'flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-full',
          isRead ? 'bg-muted' : 'bg-primary-10'
        )}
      >
        <div className={cn(isRead ? 'text-point-gray' : 'text-primary-80')}>
          {getIcon(notification.notificationType)}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <h4
          className={cn(
            'text-body-3 mb-2',
            isRead ? 'text-gray-1' : 'text-primary-100'
          )}
        >
          {notification.title}
        </h4>

        <p
          className={cn(
            'text-body-4 mb-3 line-clamp-2',
            isRead ? 'text-gray-2' : 'text-foreground'
          )}
        >
          {notification.content}
        </p>

        <time
          className={cn(
            'text-body-8',
            isRead ? 'text-disabled-foreground' : 'text-gray-2'
          )}
        >
          {formatRegAt(notification.regAt)}
        </time>
      </div>
    </button>
  )
})
NotificationItemCard.displayName = 'NotificationItemCard'

export const NotificationDropdown = ({
  children,
  onUnreadCountChange,
  onOpenChange,
}: NotificationDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setIsOpen(open)
      onOpenChange?.(open)
    },
    [onOpenChange],
  )

  const {
    notifications,
    unreadCount,
    isLoading,
    isError,
  } = useNotifications()
  const { handleMarkAsRead, handleMarkAllAsRead } = useNotificationActions(unreadCount)

  // 미읽음 수 변경 → 부모에 전파 (Header 뱃지 업데이트)
  useEffect(() => {
    onUnreadCountChange?.(unreadCount)
  }, [unreadCount, onUnreadCountChange])

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>

      <PopoverContent
        align="center"
        className="w-[416px] h-[800px] p-0 shadow-lg flex flex-col rounded-xl border border-input overflow-hidden"
        sideOffset={31}
      >
        {/* 헤더: 미읽음 수(최대 99+) + 전체 읽음 버튼 */}
        <div className="flex items-center justify-between px-7 py-4 border-b border-input flex-shrink-0">
          <h3 className="text-title-6">
            알림{' '}
            <span className="text-primary-100">{unreadCount > 99 ? '99+' : unreadCount}</span>
          </h3>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            className={cn(
              "text-body-4 text-gray-2 underline underline-offset-2",
              unreadCount <= 0 && "opacity-40"
            )}
          >
            모두 읽음
          </button>
        </div>

        {/* 알림 목록 (스크롤) — 서버가 단일 페이지(최대 99건)만 제공하므로 페이지네이션 없음 */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-4 bg-muted p-7 pr-5">
          {isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <LoadingSpinner className="w-8 h-8" />
              <p className="mt-4 text-gray-2 text-body-4">알림을 불러오는 중...</p>
            </div>
          ) : isError ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <img src="/images/common/Icon_empty_alarm.svg" alt="오류" className="w-18 h-18 opacity-40" />
              <p className="py-6 text-gray-2 text-body-2">알림을 불러올 수 없습니다</p>
            </div>
          ) : notifications.length > 0 ? (
            notifications.map((notification) => (
              <NotificationItemCard
                key={notification.notificationNo}
                notification={notification}
                onClick={handleMarkAsRead}
              />
            ))
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center">
              <img src="/images/common/Icon_empty_alarm.svg" alt="알림" className="w-18 h-18" />
              <p className="py-6 text-gray-2 text-body-2">알림이 없습니다</p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
NotificationDropdown.displayName = 'NotificationDropdown'
