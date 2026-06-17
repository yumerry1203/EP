import type { KeyboardEvent } from 'react'
import { useCallback, useEffect, useState } from 'react'

import { useAlertStore } from '@/shared/hooks/useAlert'
import { cn } from '@/shared/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { buttonVariants } from '@/shared/ui/styles/button.variants'

/**
 * useAlert 전용 모달 렌더러.
 * 앱 루트에 한 번만 두면, alert.confirm() / alert.success() 등 호출 시 이 컴포넌트가 다이얼로그를 그림.
 *
 * 사용처: useAlert() → alert.confirm(), alert.success(), alert.error() 등만 쓰면 됨.
 */
export const AlertProvider = () => {
  const { state, handleConfirm, handleCancel, handleOpenChange } = useAlertStore()

  const cancelText = state.cancelText ?? ''
  const confirmText = state.confirmText ?? '확인'

  // 다이얼로그가 열릴 때 Action 버튼에 명시적으로 포커스 — rAF cleanup으로 빠른 open/close 시 detached node 호출 방지
  const [actionNode, setActionNode] = useState<HTMLButtonElement | null>(null)
  const actionFocusRef = useCallback((node: HTMLButtonElement | null) => setActionNode(node), [])
  useEffect(() => {
    if (!actionNode) return
    const id = requestAnimationFrame(() => actionNode.focus())
    return () => cancelAnimationFrame(id)
  }, [actionNode])

  // 버튼 외 영역(설명 텍스트 등)에 포커스가 있을 때도 Enter로 확인 가능하게 처리
  const handleContentKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        handleConfirm()
      }
    },
    [handleConfirm],
  )

  if (!state.open) {
    return null
  }

  const hasTitle =
    typeof state.title === 'string' ? state.title.trim().length > 0 : state.title != null

  return (
    <AlertDialog open={state.open} onOpenChange={handleOpenChange}>
      <AlertDialogContent onKeyDown={handleContentKeyDown}>
        <AlertDialogHeader>
          <AlertDialogTitle className={hasTitle ? undefined : 'sr-only'}>
            {hasTitle ? state.title : '알림'}
          </AlertDialogTitle>
          {state.description != null && state.description !== '' && (
            <AlertDialogDescription className="text-body-1 text-gray-3">
              {state.description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className={cn(cancelText ? 'w-full' : 'justify-center')}>
          {cancelText ? (
            <AlertDialogCancel
              onClick={handleCancel}
              className="w-[50%] min-w-[206px]"
            >
              {cancelText}
            </AlertDialogCancel>
          ) : null}
          <AlertDialogAction
            ref={actionFocusRef}
            onClick={handleConfirm}
            className={cn(
              buttonVariants({ variant: 'default', size: 'lg' }),
              cancelText ? 'w-[50%] min-w-[206px]' : 'w-auto min-w-[206px]'
            )}
          >
            {confirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
AlertProvider.displayName = 'AlertProvider'
