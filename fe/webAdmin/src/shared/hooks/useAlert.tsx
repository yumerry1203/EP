import type { ReactNode } from 'react'
import { useMemo } from 'react'
import * as React from 'react'
import { create } from 'zustand'

/**
 * 문자열의 \n을 <br/>로 변환하여 ReactNode로 반환
 */
const formatMessage = (message: string): ReactNode => {
  if (!message.includes('\n')) return message
  return message.split('\n').map((line, index, array) => (
    <React.Fragment key={index}>
      {line}
      {index < array.length - 1 && <br />}
    </React.Fragment>
  ))
}

export interface AlertOptions {
  title?: ReactNode
  description?: ReactNode
  confirmText?: string
  cancelText?: string
}


interface AlertState {
  open: boolean
  isConfirm?: boolean
  title?: ReactNode
  description?: ReactNode
  confirmText?: string
  cancelText?: string
  resolve?: (value: boolean) => void
}

interface AlertStore {
  state: AlertState
  showConfirm: (options: AlertOptions) => Promise<boolean>
  /**
   * @param priority `'error'`이면 현재 표시 중인 non-confirm 다이얼로그를 즉시 닫고(resolve)
   *   새 에러 메시지를 표시한다. confirm 다이얼로그는 사용자 인터랙션이 필요해 인터럽트 불가.
   */
  showAlert: (message: string, title?: string, priority?: 'normal' | 'error') => Promise<void>
  handleConfirm: () => void
  handleCancel: () => void
  handleOpenChange: (open: boolean) => void
}

/**
 * 비동기 알림 다이얼로그 훅 (전역 상태 관리)
 * 
 * ## 특징
 * - window.confirm()과 window.alert()를 통합한 React 버전
 * - Promise 기반 비동기 API
 * - 동시 호출 방지 (직렬화)
 * - 전역 Provider로 관리 (AlertDialogComponent 불필요)
 * 
 * ## 사용법
 * ```tsx
 * const { alert } = useAlert()
 * 
 * // 확인 필요 (취소 가능)
 * const handleDelete = async () => {
 *   const ok = await alert.confirm({
 *     title: '삭제 확인',
 *     description: '정말 삭제하시겠습니까?',
 *     confirmText: '삭제',
 *     cancelText: '취소',
 *   })
 *   
 *   if (ok) {
 *     // 삭제 로직
 *   }
 * }
 * 
 * // 단순 알림 (확인만)
 * await alert.success('저장되었습니다')
 * await alert.error('로그인에 실패했습니다')
 * await alert.info('인증번호가 발송되었습니다')
 * await alert.warning('주의가 필요합니다')
 * ```
 */
const useAlertStore = create<AlertStore>((set, get) => {
  let pendingRef = false

  return {
    state: {
      open: false,
    },

    showConfirm: (options: AlertOptions): Promise<boolean> => {
      // 동시 호출 방지 — 이미 열린 알림이 있으면 새 호출을 드롭(false 반환).
      // DEV: 에러 알림이 성공 알림과 경합해 무음 드롭되는 경우를 감지하기 위해 경고 출력.
      if (pendingRef) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[useAlert] showConfirm dropped — another dialog is pending', options)
        }
        return Promise.resolve(false)
      }

      return new Promise((resolve) => {
        pendingRef = true
        const normalizedTitle =
          typeof options.title === 'string' ? formatMessage(options.title) : options.title
        const normalizedDescription =
          typeof options.description === 'string'
            ? formatMessage(options.description)
            : options.description
        set({
          state: {
            open: true,
            isConfirm: true,
            ...options,
            title: normalizedTitle,
            description: normalizedDescription,
            resolve,
          },
        })
      })
    },

    showAlert: (
      message: string,
      title?: string,
      priority?: 'normal' | 'error',
    ): Promise<void> => {
      // 에러 우선순위: 현재 non-confirm 다이얼로그를 즉시 닫고 에러를 표시
      if (pendingRef && priority === 'error') {
        const { state } = get()
        if (state.resolve && !state.isConfirm) {
          // confirm이 아닌 alert 다이얼로그만 인터럽트 (confirm은 사용자 액션 필요)
          state.resolve(true)
          set({ state: { open: false } })
          pendingRef = false
        }
      }
      // 동시 호출 방지 — 이미 열린 알림이 있으면 새 호출을 드롭(undefined 반환).
      if (pendingRef) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[useAlert] showAlert dropped — another dialog is pending', { message, title })
        }
        return Promise.resolve()
      }

      return new Promise<void>((resolve) => {
        pendingRef = true
        set({
          state: {
            open: true,
            title: title ? formatMessage(title) : undefined,
            description: formatMessage(message),
            confirmText: '확인',
            cancelText: '', // 취소 버튼 숨김
            resolve: () => {
              resolve()
            },
          },
        })
      })
    },

    handleConfirm: () => {
      const { state } = get()
      const resolve = state.resolve
      // resolve 호출 전에 state 정리 (메모리 누수 방지)
      set({
        state: {
          open: false,
        },
      })
      pendingRef = false
      // resolve 호출 (Promise 완료)
      if (resolve) {
        resolve(true)
      }
    },

    handleCancel: () => {
      const { state } = get()
      const resolve = state.resolve
      // resolve 호출 전에 state 정리 (메모리 누수 방지)
      set({
        state: {
          open: false,
        },
      })
      pendingRef = false
      // resolve 호출 (Promise 완료)
      if (resolve) {
        resolve(false)
      }
    },

    handleOpenChange: (open: boolean) => {
      if (!open) {
        const { state } = get()
        const resolve = state.resolve
        // resolve 호출 전에 state 정리 (메모리 누수 방지)
        set({
          state: {
            open: false,
          },
        })
        pendingRef = false
        // resolve 호출 (Promise 완료)
        if (resolve) {
          resolve(false)
        }
      }
      // open: true는 외부에서 직접 제어하지 않음 (showConfirm/showAlert에서만)
    },
  }
})

export const useAlert = () => {
  // 액션만 구독: Zustand 액션은 안정적인 참조 → useMemo가 실제로 메모이제이션됨
  const showConfirm = useAlertStore(state => state.showConfirm)
  const showAlert = useAlertStore(state => state.showAlert)

  const alert = useMemo(
    () => ({
      // 확인 다이얼로그 (취소 가능)
      confirm: showConfirm,

      // 성공/에러/정보/경고 알림 — 확인 버튼 항상 primary, 취소 없음
      success: (message: string, title?: string) => showAlert(message, title || ''),
      error: (message: string, title?: string) => showAlert(message, title || '', 'error'),
      info: (message: string, title?: string) => showAlert(message, title || ''),
      warning: (message: string, title?: string) => showAlert(message, title || ''),
    }),
    [showConfirm, showAlert]
  )

  return {
    alert,
  }
}

// AlertProvider에서 사용할 수 있도록 export
export { useAlertStore }
