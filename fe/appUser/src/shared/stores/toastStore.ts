import { create } from 'zustand'

import { useSystemErrorStore } from './systemErrorStore'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  message: string
  duration?: number
}

interface ToastStore {
  toasts: Toast[]
  show: (message: string, type?: ToastType, duration?: number) => void
  success: (message: string, duration?: number) => void
  error: (message: string, duration?: number) => void
  warning: (message: string, duration?: number) => void
  info: (message: string, duration?: number) => void
  remove: (id: string) => void
  clear: () => void
}

// ----------------------------------------------------------------
// Store
// ----------------------------------------------------------------
/**
 * Toast Store (RN 버전)
 *
 * 사용법:
 * ```tsx
 * const toast = useToastStore()
 * toast.success('저장되었습니다')
 * toast.error('오류가 발생했습니다')
 * ```
 */
let toastIdCounter = 0

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],

  show: (message, type = 'info', duration = 3000) => {
    /**
     * 시스템 에러 풀스크린 오버레이가 표시 중일 때는 에러/경고 토스트 억제.
     * - 오버레이의 메시지(`일시적인 오류가 발생했습니다` 등)와 동일한 에러가 toast 로 중복 표시되는 것을 막음
     * - success/info 는 사용자 액션 결과라 그대로 표시 (오버레이 해제 후 노출되거나 함께 보여도 무방)
     */
    if ((type === 'error' || type === 'warning') && useSystemErrorStore.getState().type !== null) {
      return
    }

    const id = `toast-${++toastIdCounter}`
    const toast: Toast = { id, type, message, duration }

    set((state) => ({ toasts: [...state.toasts, toast] }))

    if (duration) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }))
      }, duration)
    }
  },

  success: (message, duration) => {
    useToastStore.getState().show(message, 'success', duration)
  },

  error: (message, duration) => {
    useToastStore.getState().show(message, 'error', duration)
  },

  warning: (message, duration) => {
    useToastStore.getState().show(message, 'warning', duration)
  },

  info: (message, duration) => {
    useToastStore.getState().show(message, 'info', duration)
  },

  remove: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }))
  },

  clear: () => {
    set({ toasts: [] })
  },
}))
