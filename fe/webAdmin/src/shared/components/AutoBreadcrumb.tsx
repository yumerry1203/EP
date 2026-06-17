import { Link, type ToPathOption,useLocation } from '@tanstack/react-router'
import { Fragment } from 'react'

import { allMenuItems, type MenuItem } from '@/shared/config/menu-config'
import { isPathInMenuChildSection } from '@/shared/lib/menuPath'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb'

/**
 * 현재 경로에 맞는 메뉴 아이템 찾기 (정확 일치)
 */
const findMenuItemByPath = (path: string, items: MenuItem[]): MenuItem | null => {
  for (const item of items) {
    if (item.path === path) return item
    if (item.children) {
      const found = findMenuItemByPath(path, item.children)
      if (found) return found
    }
  }
  return null
}

/**
 * 경로에서 부모 메뉴 찾기 (자식 경로가 정확 일치하는 경우)
 */
const findParentMenu = (path: string, items: MenuItem[]): MenuItem | null => {
  for (const item of items) {
    if (item.children?.some((child) => child.path === path)) return item
  }
  return null
}

/**
 * 상세 등: menu-config의 list path와 같은 도메인인 자식 메뉴를 찾음 (가장 긴 path 우선)
 * 예: /company/group/detail → 구성원 관리 (/company/group/list)
 */
const findSectionBySegment = (
  path: string,
  items: MenuItem[]
): { parent: MenuItem; sectionChild: MenuItem } | null => {
  for (const item of items) {
    if (!item.children) continue
    const matches = item.children.filter((child) => isPathInMenuChildSection(path, child.path))
    const sectionChild = matches.sort((a, b) => b.path.length - a.path.length)[0]
    if (sectionChild) return { parent: item, sectionChild }
  }
  return null
}

/**
 * 현재 경로를 기반으로 Breadcrumb을 자동 생성하는 컴포넌트
 * 
 * ## 특징
 * - menuItems에서 현재 경로와 매칭되는 메뉴 정보를 가져와 자동 생성
 * - 일일이 선언할 필요 없이 라우트 변경 시 자동으로 업데이트
 * - 홈 링크는 자동으로 추가됨
 * 
 * ## 사용법
 * ```tsx
 * import { AutoBreadcrumb } from '@/shared/components/AutoBreadcrumb'
 * <AutoBreadcrumb />
 * ```
 */
export const AutoBreadcrumb = () => {
  const location = useLocation()
  const currentPath = location.pathname

  const currentMenu = findMenuItemByPath(currentPath, allMenuItems)
  const parentMenu = findParentMenu(currentPath, allMenuItems)
  const segmentMatch = findSectionBySegment(currentPath, allMenuItems)

  if (!currentMenu && !parentMenu && !segmentMatch) {
    return null
  }

  const breadcrumbs: Array<{ label: string; path?: string }> = []

  if (parentMenu) {
    breadcrumbs.push({ label: parentMenu.label })

    if (parentMenu.breadcrumbDepth === 1) {
      // 부모만 표시
    } else if (currentMenu) {
      breadcrumbs.push({ label: currentMenu.label })
    } else if (segmentMatch && segmentMatch.parent.id === parentMenu.id) {
      // 상세 등 같은 세그먼트 하위 경로: 들어오기 이전(목록)까지만 표시
      breadcrumbs.push({
        label: segmentMatch.sectionChild.label,
        path: segmentMatch.sectionChild.path,
      })
    }
  } else if (segmentMatch) {
    // 정확 매칭 없이 세그먼트만 매칭 (예: /group/detail) → 목록까지만 표시
    breadcrumbs.push({ label: segmentMatch.parent.label })
    breadcrumbs.push({
      label: segmentMatch.sectionChild.label,
      path: segmentMatch.sectionChild.path,
    })
  } else if (currentMenu) {
    breadcrumbs.push({ label: currentMenu.label })
  }

  if (breadcrumbs.length === 0) return null

  const lastCrumbUsesDepth1MutedStyle =
    breadcrumbs.length === 1 &&
    (parentMenu?.breadcrumbDepth === 1 ||
      (!parentMenu && !segmentMatch && currentMenu?.breadcrumbDepth === 1))

  return (
    <Breadcrumb className="min-w-0 overflow-hidden">
      <BreadcrumbList className="min-w-0">
        {/* 동적 breadcrumb */}
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1

          return (
            <Fragment key={crumb.path ?? crumb.label}>
              <BreadcrumbItem>
                { isLast
                  ? lastCrumbUsesDepth1MutedStyle ? (
                    <span aria-current="page" className="text-disabled-foreground">
                      {crumb.label}
                    </span>
                  ) : (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  )
                : crumb.path ? (
                  <BreadcrumbLink asChild>
                    <Link to={crumb.path as ToPathOption}>{crumb.label}</Link>
                  </BreadcrumbLink>
                ) 
                : ( <BreadcrumbLink>{crumb.label}</BreadcrumbLink> ) }
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
AutoBreadcrumb.displayName = "AutoBreadcrumb"
