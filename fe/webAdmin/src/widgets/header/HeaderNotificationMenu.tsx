import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

import { NotificationDropdown } from './NotificationDropdown'

interface HeaderNotificationMenuProps {
  unreadCount: number
  bellVisualActive: boolean
  onUnreadCountChange: (count: number) => void
  onPopoverOpenChange: (open: boolean) => void
  onBellHoverChange: (hover: boolean) => void
}

/** 헤더 알림(벨) 메뉴 */
export const HeaderNotificationMenu = ({
  unreadCount,
  bellVisualActive,
  onUnreadCountChange,
  onPopoverOpenChange,
  onBellHoverChange,
}: HeaderNotificationMenuProps) => (
  <NotificationDropdown
    onUnreadCountChange={onUnreadCountChange}
    onOpenChange={onPopoverOpenChange}
  >
    <Button className="px-0">
      <div className="flex items-center gap-2 px-0">
        <div
          className={cn(
            'relative flex items-center justify-center w-7 h-7 rounded-full',
            bellVisualActive && 'bg-primary-10',
          )}
          onMouseEnter={() => onBellHoverChange(true)}
          onMouseLeave={() => onBellHoverChange(false)}
        >
          <img
            className="w-5 h-5"
            src={
              bellVisualActive
                ? '/images/icons/icon_bell_on.svg'
                : '/images/icons/icon_bell.svg'
            }
            alt=""
            aria-hidden="true"
          />
          {unreadCount > 0 && (
            <span className="absolute top-[6px] right-[6px] w-[6px] h-[6px] rounded-full bg-primary" />
          )}
        </div>
        <span className="text-body-1 text-gray-3">알림</span>
      </div>
    </Button>
  </NotificationDropdown>
)
