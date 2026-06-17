import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'

import { ErrorBoundary } from '@/shared/components/ErrorBoundary'
import { NotFoundView } from '@/shared/components/NotFoundView'
import { RouteErrorView } from '@/shared/components/RouteErrorView'
import { SystemErrorPage } from '@/shared/components/system-error-page'
import { ENV } from '@/shared/config/env'
const RootComponent = () => {
  return (
    <ErrorBoundary>
      <Outlet />
      <SystemErrorPage />
      {ENV.IS_DEV && <TanStackRouterDevtools />}
    </ErrorBoundary>
  )
}
RootComponent.displayName = "RootComponent"

export const Route = createRootRoute({
  component: RootComponent,
  // 매칭되지 않은 URL(404) — React 렌더 예외는 ErrorBoundary가, 라우트 로드 에러는 errorComponent가 담당
  notFoundComponent: NotFoundView,
  errorComponent: RouteErrorView,
})
