import { create } from 'zustand'

const INITIAL_STATE = {
  selectedEventCode: null as string | null,
  selectedEventNo: null as number | null,
  selectedEventClientNo: null as number | null,
  selectedEventStartDate: null as string | null,
  selectedEventEndDate: null as string | null,
  selectedEventTitle: '행사를 선택해주세요',
}

interface EventSelectionState {
  /** 선택된 행사 코드 (서버 eventCode). null이면 미선택 상태 */
  selectedEventCode: string | null
  /** 선택된 행사 번호 (서버 eventNo). 교통수단 등 eventNo 필요 API에서 사용. null이면 미선택 */
  selectedEventNo: number | null
  /**
   * 선택된 행사의 주관 회사 PK (getEvent `clientNo`). OWNER가 조직/회사 범위 API(`targetClientNo`)
   * 스코핑에 사용한다. 모든 event 하위 도메인(transport·member·room·schedule)이 공통으로 참조.
   * null이면 미선택 또는 상세(getEvent) 미로드.
   */
  selectedEventClientNo: number | null
  /** 선택된 행사 시작일 (YYYYMMDD) */
  selectedEventStartDate: string | null
  /** 선택된 행사 종료일 (YYYYMMDD) */
  selectedEventEndDate: string | null
  /** 선택된 행사 제목. 미선택 시 UI 플레이스홀더 */
  selectedEventTitle: string
  setSelectedEvent: (
    eventCode: string | null,
    title: string,
    eventNo?: number | null,
    startDate?: string | null,
    endDate?: string | null,
    clientNo?: number | null,
  ) => void
  reset: () => void
}

export const useEventSelectionStore = create<EventSelectionState>((set) => ({
  ...INITIAL_STATE,
  setSelectedEvent: (
    eventCode,
    title,
    eventNo = null,
    startDate = null,
    endDate = null,
    clientNo = null,
  ) =>
    set({
      selectedEventCode: eventCode,
      selectedEventTitle: eventCode ? title : INITIAL_STATE.selectedEventTitle,
      selectedEventNo: eventNo,
      selectedEventClientNo: eventCode ? clientNo : null,
      selectedEventStartDate: eventCode ? startDate : null,
      selectedEventEndDate: eventCode ? endDate : null,
    }),
  reset: () => set({ ...INITIAL_STATE }),
}))
