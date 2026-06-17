import '@/app/api/setup'
import '@/app/api/setupPageViewTracker'

import { router } from '@/app/router/router'
import { MaskingAuthHost } from '@/features/masking/ui/MaskingAuthHost'
import { AlertProvider } from '@/shared/components/AlertProvider'
import { ErrorBoundary } from '@/shared/components/ErrorBoundary'
import { TooltipProvider } from '@/shared/ui/tooltip'

import { AuthInit } from './AuthInit'
import { CommonCodeProvider } from './CommonCodeProvider'
import { MaskingSessionProvider } from './MaskingSessionProvider'
import { NotificationInit } from './NotificationInit'
import { QueryProvider } from './QueryProvider'
interface AppProvidersProps {
  children: React.ReactNode
}

/** ErrorBoundary "재시도" 동선 — 라우터는 app 레이어 소유이므로 onReset으로 주입(shared → app 역참조 회피) */
const handleErrorBoundaryReset = () => {
  if (router.history.canGoBack()) {
    router.history.back()
    return
  }
  void router.navigate({ to: '/event/list' })
}

/**
 * 모든 프로바이더 조합
 *
 * 순서:
 * ErrorBoundary → QueryProvider → AuthInit → CommonCodeProvider → MaskingSessionProvider → NotificationInit → UI
 * - ErrorBoundary: 렌더링 예외를 앱 최상위에서 잡아 흰 화면 방지
 * - MaskingSessionProvider: PII 마스킹 해제 TTL 타이머·visibilitychange·로그아웃 감시
 * - MaskingAuthHost: PII 마스킹 인증 팝업 글로벌 호스트(어디서든 useRequireMaskingAuth 로 트리거)
 * - NotificationInit: 알림 REST 목록 + SSE (`docs/FRONTEND-DEVELOPMENT-GUIDE.md` §5.5)
 * - SystemErrorPage: `routes/__root.tsx` (RouterProvider 안) — ErrorPageShell `<Link>` 컨텍스트 필요
 */
export const AppProviders = ({ children }: AppProvidersProps) => {
  return (
    <ErrorBoundary onReset={handleErrorBoundaryReset}>
      <QueryProvider>
        <AuthInit>
          <CommonCodeProvider>
            <MaskingSessionProvider>
              <NotificationInit>
                <TooltipProvider delayDuration={0}>
                  {children}
                  <MaskingAuthHost />
                  <AlertProvider />
                </TooltipProvider>
              </NotificationInit>
            </MaskingSessionProvider>
          </CommonCodeProvider>
        </AuthInit>
      </QueryProvider>
    </ErrorBoundary>
  )
}
AppProviders.displayName = "AppProviders"

