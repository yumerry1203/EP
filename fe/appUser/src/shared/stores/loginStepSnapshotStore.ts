import type { LoginStepResponseV1 } from '@repo/api/auth'
import { create } from 'zustand'

/**
 * 로그인 Step 3~5 화면에서 직전 API 응답(`stepData`)을 읽기 위한 스냅샷.
 * 네비게이션 직전에 설정하고, Step 99 완료 시 비운다.
 */
interface LoginStepSnapshotState {
  snapshot: LoginStepResponseV1 | null
  setSnapshot: (s: LoginStepResponseV1 | null) => void
}

export const useLoginStepSnapshotStore = create<LoginStepSnapshotState>((set) => ({
  snapshot: null,
  setSnapshot: (snapshot) => set({ snapshot }),
}))
