import { useCallback, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { usePermissions } from '@/entities/auth/usePermissions'
import { useLogout } from '@/features/auth/logout/useLogout'
import { useOrgSwitch } from '@/features/auth/useOrgSwitch'
import { MaskingTogglePopup } from '@/features/masking/ui/MaskingTogglePopup'
import { useMaskingCountdown } from '@/features/masking/useMaskingCountdown'
import { useMaskingToggle } from '@/features/masking/useMaskingToggle'
import { AutoBreadcrumb } from '@/shared/components/AutoBreadcrumb'
import { SelectBox } from '@/shared/components/combobox'
import { PERMISSIONS } from '@/shared/constants/permissions'
import { formatSeconds } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Switch } from '@/shared/ui/switch'

import { HeaderLogoutButton } from './HeaderLogoutButton'
import { HeaderNotificationMenu } from './HeaderNotificationMenu'
import { HeaderUserProfileLink } from './HeaderUserProfileLink'

/**
 * 헤더 컴포넌트
 */
export const Header = () => {
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0)
  const [notificationPopoverOpen, setNotificationPopoverOpen] = useState(false)
  const [bellTriggerHover, setBellTriggerHover] = useState(false)
  const user = useAuthStore((s) => s.user)
  const logoutMutation = useLogout()
  const { orgItems, currentValue, handleOrgChange, isOrgSwitching } =
    useOrgSwitch()
  const { hasPermission } = usePermissions()

  const handleLogout = useCallback(() => {
    logoutMutation.mutate()
  }, [logoutMutation])
  const handleUnreadCountChange = useCallback(
    (count: number) => setUnreadNotificationsCount(count),
    [],
  )

  const bellVisualActive = notificationPopoverOpen || bellTriggerHover

  // PII 마스킹 토글
  const canUseMasking = hasPermission(PERMISSIONS.PII_MASK_UNLOCK_GRANT)
  const masking = useMaskingToggle()
  const countdown = useMaskingCountdown()

  const { openPopup: openMaskingPopup, handleRevoke: handleMaskingRevoke } =
    masking
  const handleToggleChange = useCallback(
    (checked: boolean) => {
      if (checked) {
        openMaskingPopup()
      } else {
        void handleMaskingRevoke()
      }
    },
    [openMaskingPopup, handleMaskingRevoke],
  )

  return (
    <header className="flex justify-between items-center w-full min-h-[60px] px-10 border-b border-input shrink-0">
      {/* 네비게이션 (좁을 때 줄어듦, 우측은 항상 고정) */}
      <div className="min-w-0 flex-1 flex items-center mr-6">
        <AutoBreadcrumb />
      </div>

      {/* 우측 액션: 관리자님·조직·마스킹·알림·마이페이지·로그아웃 항상 상단 우측 고정 */}
      <div className="flex items-center shrink-0">
        <p className="text-body-1 mr-6">{user?.userName} 님</p>
        <SelectBox
          items={orgItems}
          value={currentValue}
          onChange={handleOrgChange}
          disabled={isOrgSwitching}
          size="sm"
          width="w-[164px]"
        />
        <div className="flex items-center ml-8">
          {/* 개인정보 숨기기 토글 — 알림 드롭다운 앞 */}
          {canUseMasking && (
            <>
              <div className="flex items-center gap-3">
                <span className="text-body-1 text-gray-3">
                  개인정보 열람
                </span>
                <div className="flex items-center gap-2">
                  {masking.switchChecked && (
                    <span className="text-body-1 font-semibold text-primary">
                      {formatSeconds(countdown)}
                    </span>
                  )}
                  <Switch
                    checked={masking.switchChecked}
                    onCheckedChange={handleToggleChange}
                    disabled={masking.revokePending}
                  />
                </div>
                {masking.switchChecked && (
                  <Button
                    variant="common"
                    size="default"
                    className="h-7 rounded-sm px-3 text-body-7"
                    onClick={masking.handleRefresh}
                    disabled={masking.refreshPending}
                  >
                    연장
                  </Button>
                )}
              </div>
              <span className="mx-5 inline-block w-px h-4 bg-input" />
            </>
          )}

          <HeaderNotificationMenu
            unreadCount={unreadNotificationsCount}
            bellVisualActive={bellVisualActive}
            onUnreadCountChange={handleUnreadCountChange}
            onPopoverOpenChange={setNotificationPopoverOpen}
            onBellHoverChange={setBellTriggerHover}
          />
          <span className="mx-5 inline-block w-px h-4 bg-input" />
          <HeaderUserProfileLink />
          <span className="mx-5 inline-block w-px h-4 bg-input" />
          <HeaderLogoutButton onLogout={handleLogout} />
        </div>
      </div>

      {/* 마스킹 해제 팝업 */}
      {canUseMasking && (
        <MaskingTogglePopup
          open={masking.open}
          onOpenChange={masking.setOpen}
          auth={masking.authProps}
          mobileVerified={masking.mobileVerified}
          reasonOptions={masking.reasonOptions}
          reasonType={masking.reasonType}
          onReasonTypeChange={masking.setReasonType}
          onGrant={masking.handleGrant}
          grantPending={masking.grantPending}
        />
      )}
    </header>
  )
}
Header.displayName = 'Header'
