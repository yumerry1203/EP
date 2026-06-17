import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export type MobileWebviewLayoutProps = {
  /** 상단 영역(타이틀, 뒤로가기 등) */
  header?: string
  /** 본문 — 스크롤 영역 */
  children: ReactNode
  /** 하단 버튼 텍스트 */
  cancelText?: string
  confirmText?: string
  onConfirm?: () => void
  onCancel?: () => void
  /** 참가 확인 등 필수 확인 전 비활성화(예: 약관 동의 전) */
  confirmDisabled?: boolean
  className?: string
}

/**
 * 카카오 인앱 등 모바일 웹뷰 전용: 헤더 + 스크롤 콘텐츠 + 하단 버튼
 */
export const MobileWebviewLayout = ({
  header,
  children,
  cancelText,
  confirmText,
  onConfirm,
  onCancel,
  confirmDisabled = false,
  className,
}: MobileWebviewLayoutProps) => {
  return (
    <div
      className={cn(
        'flex h-[100dvh] w-full max-w-[600px] flex-col bg-background shadow-default',
        className,
      )}
    >
      {/* 헤더 */}
      {header && (
      <header className="flex items-center gap-4 px-6 py-4">
        <X className="h-7 w-7" strokeWidth={1.5} aria-hidden />
          <h1 className="text-title-4 font-bold">{header}</h1>
        </header>
      )}

      {/* 본문 */}
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        {children}
      </main>

      {/* 하단 버튼 */}
        <div className={cn("flex w-full", cancelText && confirmText ? 'justify-between' : 'justify-center')}>
          {cancelText && (
          <Button 
            size="lg" 
            variant="ghost"
            className="w-full rounded-none border-t border-gray-3" 
            onClick={() => {
              onCancel?.()
            }}
          >
            {cancelText}
          </Button>
          )}
          {confirmText && (
            <Button
              size="lg"
              variant="default"
              className="w-full rounded-none"
              type="button"
              disabled={confirmDisabled}
              onClick={() => {
                onConfirm?.()
              }}
            >
                {confirmText}
              </Button>
            )}
          </div>
    </div>
  )
}
MobileWebviewLayout.displayName = 'MobileWebviewLayout'
