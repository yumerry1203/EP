import { create } from 'zustand'

/**
 * 일정 체크인 모달 표시 상태 — 인앱/푸시 트리거의 **공통 수렴점**.
 *
 * 컴포넌트 트리 밖(FCM 푸시 탭 핸들러)과 TODAY 화면이 모두 접근하므로 shared store 로 둔다.
 * 두 트리거가 `openCheckin(scheduleCode)` 로 모이고, TODAY `HomePage` 가
 * `pendingScheduleCode` 로 getToday `checkinScheduleList` 에서 일정을 찾아 모달을 띄운다.
 *   - ① 푸시(APPPU-019) 탭 → `useFcmNavigation` 이 `openCheckin(scheduleCode)` + TODAY 이동
 *   - ② TODAY 진입/refetch 시 `useCheckinAutoOpen` 이 `checkinScheduleList`(서버: 시작 10분 전·미체크인,
 *     시간순 정렬) 의 가장 임박한 미닫힘 일정을 자동으로 `openCheckin`
 *
 * **재노출 방지**: 서버는 체크인 전까지 같은 일정을 계속 내려주므로(닫힘 개념 없음),
 * 사용자가 닫거나 체크인한 일정 코드를 `dismissedScheduleCodes` 에 세션 단위로 기록해
 * `useCheckinAutoOpen` 이 다시 띄우지 않도록 한다(앱 재시작 시 초기화).
 */
interface CheckinModalState {
  /** 체크인 모달을 띄울 대상 일정 코드. null 이면 닫힘 */
  pendingScheduleCode: string | null
  /** 세션 동안 닫음/체크인 처리된 일정 코드 — 자동 재노출 제외 */
  dismissedScheduleCodes: string[]
  openCheckin: (scheduleCode: string) => void
  /** 닫기/체크인 완료 — 현재 일정을 dismissed 에 기록하고 모달을 닫는다 */
  dismissCheckin: () => void
  /** 세션/조직 전환 시 전체 리셋 — 모달 닫기 + dismissed 비움 (로그아웃·비밀번호변경·토큰클리어·조직전환) */
  closeCheckin: () => void
}

export const useCheckinModalStore = create<CheckinModalState>((set) => ({
  pendingScheduleCode: null,
  dismissedScheduleCodes: [],
  openCheckin: (scheduleCode) => set({ pendingScheduleCode: scheduleCode }),
  dismissCheckin: () =>
    set((state) => {
      const code = state.pendingScheduleCode
      if (!code) return state
      return {
        pendingScheduleCode: null,
        dismissedScheduleCodes: state.dismissedScheduleCodes.includes(code)
          ? state.dismissedScheduleCodes
          : [...state.dismissedScheduleCodes, code],
      }
    }),
  closeCheckin: () => set({ pendingScheduleCode: null, dismissedScheduleCodes: [] }),
}))
