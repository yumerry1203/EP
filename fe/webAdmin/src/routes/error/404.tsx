import { createFileRoute } from '@tanstack/react-router'

import { NotFoundView } from '@/shared/components/NotFoundView'

/**
 * 일시적 시스템 오류 전면 (`temporary`, Figma 404에러).
 * 라우트 경로 `/error/404` 는 기존 URL 호환용 — 화면은 `NotFoundView`(= temporary) 와 동일.
 */
export const Route = createFileRoute('/error/404')({
  component: NotFoundView,
})
