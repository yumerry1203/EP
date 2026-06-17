import { createRouter } from '@tanstack/react-router'

import { routeTree } from '@/routeTree.gen'

/**
 * 라우터 싱글톤
 * - main.tsx에서 RouterProvider에 주입
 * - React 컨텍스트 밖(`app/api/setup.ts` 등)에서 임페러티브 navigate가 필요한 경우 직접 import
 */
export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
