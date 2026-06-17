import { useEffect, useRef } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'

export type UseConfirmDialogOptions = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  /** 진행 중인 뮤테이션이 있을 때 다이얼로그를 열지 않음 */
  isPending?: boolean
  /** true: onConfirm 완료 후 닫힘 (취소 등 비동기 완료 대기). false(기본): 확인 즉시 닫힘 */
  closeAfterConfirm?: boolean
}

/**
 * useEffect + alert.confirm + ref 캡처 + cancelled 가드 패턴의 공통 추출.
 * 확인 다이얼로그를 열어야 하는 훅에서 재사용한다.
 */
export const useConfirmDialog = ({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmText = '예',
  cancelText = '아니요',
  isPending = false,
  closeAfterConfirm = false,
}: UseConfirmDialogOptions) => {
  const { alert } = useAlert()
  const onConfirmRef = useRef(onConfirm)
  const onOpenChangeRef = useRef(onOpenChange)

  useEffect(() => {
    onConfirmRef.current = onConfirm
  }, [onConfirm])

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  useEffect(() => {
    if (!open || isPending) return
    let cancelled = false

    const run = async () => {
      const ok = await alert.confirm({ title, description, confirmText, cancelText })
      if (cancelled) return
      if (closeAfterConfirm) {
        if (!ok) {
          onOpenChangeRef.current(false)
          return
        }
        try {
          await onConfirmRef.current()
        } finally {
          if (!cancelled) onOpenChangeRef.current(false)
        }
      } else {
        onOpenChangeRef.current(false)
        if (!ok) return
        try {
          await onConfirmRef.current()
        } catch {
          // onConfirm 내부 useMutation 에러는 MutationCache.onError 전역 핸들러가 처리.
          // useEffect 바운더리 밖으로 전파되는 것만 방지.
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [open, isPending, alert, title, description, confirmText, cancelText, closeAfterConfirm])
}
