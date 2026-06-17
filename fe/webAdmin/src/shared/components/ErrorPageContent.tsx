import type { ReactNode } from 'react'

import { Button } from '@/shared/ui/button'

type ErrorPageContentProps = {
  iconSrc: string
  iconAlt: string
  title: string
  description: ReactNode
  retryLabel?: string
  isRetrying?: boolean
  onRetry: () => void
}

/**
 * 에러 전면 본문 (Figma Contents/Txt — 104px 아이콘 · title-1 · body-2 · 56px gradient 버튼).
 */
export const ErrorPageContent = ({
  iconSrc,
  iconAlt,
  title,
  description,
  retryLabel = '재시도',
  isRetrying = false,
  onRetry,
}: ErrorPageContentProps) => {
  return (
    <div className="flex w-full max-w-[416px] flex-col items-center gap-10">
      <img
        src={iconSrc}
        alt={iconAlt}
        className="size-[104px] shrink-0"
        width={104}
        height={104}
      />
      <div className="flex w-full flex-col items-center gap-10">
        <div className="flex w-full flex-col items-center gap-6 text-center">
          <h1 id="system-error-title" className="text-title-1 text-gray-4">
            {title}
          </h1>
          <div className="text-body-2 text-gray-3">{description}</div>
        </div>
        <Button
          type="button"
          variant="default"
          size="lg"
          className="w-full"
          disabled={isRetrying}
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      </div>
    </div>
  )
}
ErrorPageContent.displayName = 'ErrorPageContent'
