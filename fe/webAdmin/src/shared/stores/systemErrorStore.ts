import type { SystemErrorType } from '@repo/api'
import { create, type StoreApi, type UseBoundStore } from 'zustand'

// SystemErrorType·classifySystemError 정본: @repo/api error-utils (web·app 공용 단일 정의)
// temporary 카피는 Figma 404에러 프레임 기준

interface SystemErrorState {
  type: SystemErrorType | null
  retry: (() => void | Promise<unknown>) | null
  isRetrying: boolean
  show: (type: SystemErrorType, retry: () => void | Promise<unknown>) => void
  hide: () => void
  setRetrying: (v: boolean) => void
}

/** Vite 청크 이중 로드 시에도 QueryCache·`SystemErrorPage` 가 동일 store 를 쓰도록 global 싱글톤 */
const SYSTEM_ERROR_STORE_KEY = Symbol.for('@moggoji/webAdmin/systemErrorStore')

type SystemErrorStore = UseBoundStore<StoreApi<SystemErrorState>>

const createSystemErrorStore = (): SystemErrorStore =>
  create<SystemErrorState>((set) => ({
    type: null,
    retry: null,
    isRetrying: false,
    show: (type, retry) => set({ type, retry, isRetrying: false }),
    hide: () => set({ type: null, retry: null, isRetrying: false }),
    setRetrying: (v) => set({ isRetrying: v }),
  }))

const globalRef = globalThis as typeof globalThis & {
  [SYSTEM_ERROR_STORE_KEY]?: SystemErrorStore
}

export const useSystemErrorStore: SystemErrorStore =
  globalRef[SYSTEM_ERROR_STORE_KEY] ?? (globalRef[SYSTEM_ERROR_STORE_KEY] = createSystemErrorStore())
