import type { ReactNode } from 'react'
import { create } from 'zustand'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
export interface AlertOptions {
  title?: ReactNode
  description?: ReactNode
  confirmText?: string
  cancelText?: string
}

interface AlertState {
  open: boolean
  title?: ReactNode
  description?: ReactNode
  confirmText?: string
  cancelText?: string
  resolve?: (value: boolean) => void
}

interface AlertStore {
  state: AlertState
  showConfirm: (options: AlertOptions) => Promise<boolean>
  showAlert: (message: string, title?: string) => Promise<void>
  handleConfirm: () => void
  handleCancel: () => void
  handleOpenChange: (open: boolean) => void
}

// ----------------------------------------------------------------
// Store
// ----------------------------------------------------------------
/**
 * Alert Dialog Store (RN 버전)
 *
 * window.confirm/alert 대신 사용하는 Promise 기반 다이얼로그 스토어
 *
 * 사용법:
 * ```tsx
 * const showConfirm = useAlertStore((s) => s.showConfirm)
 * const showAlert = useAlertStore((s) => s.showAlert)
 *
 * const ok = await showConfirm({
 *   title: '삭제 확인',
 *   description: '정말 삭제하시겠습니까?',
 *   confirmText: '삭제',
 *   cancelText: '취소',
 * })
 *
 * await showAlert('저장되었습니다')
 * ```
 */
export const useAlertStore = create<AlertStore>((set, get) => {
  let pendingRef = false

  return {
    state: { open: false },

    showConfirm: (options: AlertOptions): Promise<boolean> => {
      if (pendingRef) return Promise.resolve(false)

      return new Promise((resolve) => {
        pendingRef = true
        set({ state: { open: true, ...options, resolve } })
      })
    },

    showAlert: (message: string, title?: string): Promise<void> => {
      if (pendingRef) return Promise.resolve()

      return new Promise<void>((resolve) => {
        pendingRef = true
        set({
          state: {
            open: true,
            title: title ?? '',
            description: message,
            confirmText: '확인',
            cancelText: '',
            resolve: () => resolve(),
          },
        })
      })
    },

    handleConfirm: () => {
      const { state } = get()
      const resolve = state.resolve
      set({ state: { open: false } })
      pendingRef = false
      resolve?.(true)
    },

    handleCancel: () => {
      const { state } = get()
      const resolve = state.resolve
      set({ state: { open: false } })
      pendingRef = false
      resolve?.(false)
    },

    handleOpenChange: (open: boolean) => {
      if (!open) {
        const { state } = get()
        const resolve = state.resolve
        set({ state: { open: false } })
        pendingRef = false
        resolve?.(false)
      }
    },
  }
})
