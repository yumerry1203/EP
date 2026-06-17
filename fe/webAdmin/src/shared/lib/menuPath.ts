/**
 * 메뉴에 등록된 list 경로와 현재 URL이 같은 "도메인"인지 (상세 등 depth 동일·prefix 일치)
 * Sidebar active / AutoBreadcrumb 섹션 매칭에 공통 사용
 */
export const isPathInMenuChildSection = (pathname: string, menuPath: string): boolean => {
  const menuSegments = menuPath.split('/').filter(Boolean)
  const pathSegments = pathname.split('/').filter(Boolean)
  const dirSegments = menuSegments.slice(0, -1)
  if (dirSegments.length === 0) return false
  if (pathSegments.length !== dirSegments.length + 1) return false
  return dirSegments.every((seg, i) => pathSegments[i] === seg)
}
