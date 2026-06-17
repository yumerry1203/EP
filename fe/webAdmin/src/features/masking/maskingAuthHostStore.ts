/**
 * 마스킹 인증 호스트 store
 *
 * useRequireMaskingAuth(가드 훅)가 트리거를 dispatch하고 MaskingAuthHost(글로벌 단일 인스턴스)가 구독한다.
 * persist 없음 — 트리거는 휘발성. 세션 자체는 entities/masking/store 가 단일 진실.
 */
import { create } from 'zustand'

interface MaskingAuthHostState {
  /** 가드 훅이 인증 팝업을 요청한 상태 */
  isRequested: boolean
  /** 가드 훅 → 호스트: 팝업 open 요청 */
  request: () => void
  /** 호스트 → 가드 훅: 팝업 닫힘·인증 완료 후 트리거 리셋 */
  dismiss: () => void
}

export const useMaskingAuthHostStore = create<MaskingAuthHostState>((set) => ({
  isRequested: false,
  request: () => set({ isRequested: true }),
  dismiss: () => set({ isRequested: false }),
}))
