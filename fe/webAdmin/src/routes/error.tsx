import { createFileRoute,Outlet } from '@tanstack/react-router'

/**
 * 에러 전용 레이아웃 (사이드바·헤더 없음)
 * - 403, 404 등 전체 화면 에러 페이지용
 */
const ErrorLayout = () => {
  return <Outlet />
}
ErrorLayout.displayName = 'ErrorLayout'

export const Route = createFileRoute('/error')({
  component: ErrorLayout,
})
