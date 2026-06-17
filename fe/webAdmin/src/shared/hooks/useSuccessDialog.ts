import { useEffect, useRef } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'

export type UseSuccessDialogOptions = {
  open: boolean
  onOpenChange: (open: boolean) => void
  message: string
  title?: string
  /** alert 종류 (기본 'success') */
  variant?: 'success' | 'info'
}

/**
 * useEffect + alert.success/info + cancelled 가드 패턴의 공통 추출.
 * 완료 안내 다이얼로그를 열어야 하는 훅에서 재사용한다.
 */
export const useSuccessDialog = ({
  open,
  onOpenChange,
  message,
  title,
  variant = 'success',
}: UseSuccessDialogOptions) => {
  const { alert } = useAlert()
  const onOpenChangeRef = useRef(onOpenChange)

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange
  }, [onOpenChange])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const run = async () => {
      await alert[variant](message, title)
      if (!cancelled) onOpenChangeRef.current(false)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [open, alert, message, title, variant])
}
