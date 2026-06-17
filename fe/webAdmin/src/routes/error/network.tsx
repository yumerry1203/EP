import { createFileRoute } from '@tanstack/react-router'

import { NetworkErrorView } from '@/shared/components/NetworkErrorView'

/**
 * 네트워크 시스템 오류 전면 (`network`). QA·직접 접속용 — 실사용은 `SystemErrorPage` 오버레이.
 */
export const Route = createFileRoute('/error/network')({
  component: NetworkErrorView,
})
