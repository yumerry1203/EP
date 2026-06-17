import { Link, useLocation } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { UserRoleBadge } from '@/entities/auth/ui/UserRoleBadge'
import { usePermissions } from '@/entities/auth/usePermissions'
import { sidebarMenuItems } from '@/shared/config/menu-config'
import { isPathInMenuChildSection } from '@/shared/lib/menuPath'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

import { BusinessInfoModal } from './BusinessInfoModal'

/**
 * 사이드바 컴포넌트
 */

export const Sidebar = () => {
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const currentClient = useAuthStore((s) => s.currentClient)
  const { hasAllPermissions } = usePermissions()
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [businessInfoOpen, setBusinessInfoOpen] = useState(false)

  const visibleMenuItems = useMemo(
    () =>
      sidebarMenuItems.filter(
        (item) => !item.requiredPermissions?.length || hasAllPermissions(item.requiredPermissions)
      ),
    [hasAllPermissions]
  )

  // 경로에 맞춰 해당 섹션 부모 메뉴 자동 열기 (상세/하위에서도 포커스 유지)
  useEffect(() => {
    const pathname = location.pathname
    const parent = sidebarMenuItems.find((item) =>
      item.children?.some((child) => isPathInMenuChildSection(pathname, child.path))
    )
    setOpenMenuId(parent?.id ?? null)
  }, [location.pathname])

  const isActive = useCallback((path: string) => {
    return (
      location.pathname === path ||
      location.pathname.startsWith(path + '/') ||
      isPathInMenuChildSection(location.pathname, path)
    )
  }, [location.pathname])
  
  return (
    <div
      className={cn(
        'relative shrink-0 self-stretch border-r border-input bg-white transition-all duration-300',
        collapsed ? 'w-[92px]' : 'w-[280px] min-w-[280px]',
      )}
    >
    <aside
      className={cn(
        'sticky top-0 flex h-screen min-h-0 flex-col justify-between overflow-y-auto pt-20 pb-10',
        collapsed ? 'px-4' : 'px-5',
      )}
    >
      {/* 열림/접힘 버튼 */}
      <button
        type="button"
        aria-label={collapsed ? '사이드바 열기' : '사이드바 접기'}
        className={cn(
          'absolute',
          collapsed
            ? 'top-5 right-[30px]'
            : 'top-4 right-4'
        )}
        onClick={() => setCollapsed((prev) => !prev)}
      >
        {collapsed ? (
          <img src="/images/common/icon_nav.svg" alt="" />
        ) : (
          <img src="/images/common/icon_nav_short.svg" alt="" />
        )}
      </button>
      
      <div>
        {/* nav-profile */}
        <div className="flex flex-col items-center justify-between">
          <div>
            <img
              src="/images/common/icon_nav_empty.svg"
              alt="logo"
              fetchPriority="high"
            />
          </div>
          {!collapsed && currentClient && (
            <>
              <div className="text-title-6 mt-6">{user?.orgnzName ?? '-'}</div>
              {user?.userRole ? (
                <UserRoleBadge userRole={user.userRole} className="mt-3" />
              ) : null}
            </>
          )}
        </div>
        <div>
          <nav className="w-full mt-8">
            {/* 일반 메뉴 */}
            {visibleMenuItems.map((item) => {
              const isOpen = openMenuId === item.id
              return (
                <div key={item.id} className="relative mt-3">
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setOpenMenuId((prev) => (prev === item.id ? null : item.id))
                    }
                    className={cn(
                      'flex w-full py-3 h-[56px] rounded-md text-title-8',
                      collapsed ? 'justify-center' : 'justify-between',
                      isOpen
                        ? 'bg-primary-gradient text-primary-foreground'
                        : 'text-gray-3'
                    )}
                  >
                    <div className="flex gap-x-3">
                      <img
                        src={`/images/common/icon_nav_${item.icon}${isOpen ? '_on' : ''}.svg`}
                        alt={item.icon}
                      />
                      {!collapsed && <span>{item.label}</span>}
                    </div>

                    {!collapsed && (
                      <img
                        src={`/images/common/icon_nav_arrow_${isOpen ? 'up' : 'down'}.svg`}
                        alt="arrow"
                      />
                    )}
                  </Button>

                  {collapsed && (
                    <span className="mt-2 text-body-6 text-gray-3 text-center block">
                      {item.label}
                    </span>
                  )}                
                  
                  {/* 하위 메뉴 */}
                  {item.children && (
                    <div
                      className={cn(
                        'overflow-hidden',
                        !collapsed && isOpen && 'max-h-[500px] mt-1', //transition-all duration-500
                        !collapsed && !isOpen && 'max-h-0',
                        collapsed && !isOpen && 'hidden',
                        collapsed && isOpen && 'max-h-auto absolute top-0 left-[calc(100%+16px)] z-sidebar-submenu border rounded-md border-input w-[196px] p-4 shadow-default bg-white',
                      )}
                    >
                      {item.children.map((child) => {
                        const active = isActive(child.path)
                        return (
                          <Link
                            key={child.id}
                            to={child.path}
                            className={cn(
                              'flex items-center py-3 pl-12 rounded-md text-body-2 text-gray-2 transition-colors hover:bg-disabled',
                              collapsed && 'pl-4',
                              isOpen && active &&
                                'bg-disabled text-gray-3 text-body-1'
                            )}
                          >
                            {child.label}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
            
          </nav>
        </div>
      </div>
      {!collapsed && (
        <div>
          <a
            href="https://fingate.kr/"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full py-2.5 text-center rounded-sm bg-muted text-gray-3 text-body-5 mt-10"
          >
            회사소개
          </a>
          <div className="flex items-center text-gray-3 text-body-8 mt-4">
            <Link to="/terms/TermsOfServicePage" className="shrink-0">이용약관</Link>
            <div className="w-px h-2 bg-input mx-2" />
            <Link
              to="/terms/PrivacyPolicyPage"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              개인정보처리방침
            </Link>
            <BusinessInfoModal
              open={businessInfoOpen}
              onOpenChange={setBusinessInfoOpen}
            >
              <Button
                type="button"
                variant="border"
                size="sm"
                className="ml-3 w-[76px] px-2"
              >
                사업자 정보
              </Button>
            </BusinessInfoModal>
          </div>
          <div className="text-gray-2 text-body-6 mt-5">ⓒ FINGATE Corp.</div>
        </div>
      )}
    </aside>
    </div>
  )
}
Sidebar.displayName = "Sidebar"
