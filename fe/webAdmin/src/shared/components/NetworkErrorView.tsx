import { useRouter } from '@tanstack/react-router'

import { SystemErrorFullPage } from '@/shared/components/SystemErrorFullPage'

type NetworkErrorViewProps = {
  onRetry?: () => void
}

/**
 * @deprecated `SystemErrorFullPage` / `SystemErrorPage` 사용. `/error/network`·라우트 폴백 호환용.
 */
export const NetworkErrorView = ({ onRetry }: NetworkErrorViewProps) => {
  const router = useRouter()

  const handleRetry = () => {
    if (onRetry) {
      onRetry()
      return
    }
    void router.invalidate()
    window.location.reload()
  }

  return <SystemErrorFullPage type="network" onRetry={handleRetry} />
}
NetworkErrorView.displayName = 'NetworkErrorView'
