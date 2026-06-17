/**
 * 공통코드 글로벌 Zustand 스토어
 *
 * - codeGroup별 코드 목록(서버 응답 구조와 동일)을 저장
 * - 순수 상태 컨테이너 — 비동기 로직 없음 (actions.ts 가 담당)
 * - 모노레포 양 앱(webAdmin / appUser)이 공유하는 인터페이스
 *
 * 주의: 이 모듈은 각 앱 번들 안에서 독립 인스턴스로 동작한다.
 * 같은 패키지를 import 하지만 런타임 메모리는 분리됨 — 의도된 설계.
 */
import { create } from 'zustand'

import type { CommonCodeItem, CommonCodeType } from '@repo/api/common-code'

/**
 * 공통코드 스토어 데이터 맵
 *
 * @repo/api 의 `CommonCodeMap` 은 서버 DTO 기준 `CommonCodeDto[]` 인데,
 * 스토어는 프론트 전용 확장 필드(icon 등)가 포함된 `CommonCodeItem[]` 을 보관한다.
 * (예: `SCHEDULE_TYPE` 코드의 아이콘을 FE 가 enrichment 후 setCodeType 으로 갱신)
 */
export type CommonCodeMap = Partial<Record<string, CommonCodeItem[]>>

export interface CommonCodeState {
  /** codeGroup별 코드 목록 */
  data: CommonCodeMap
  isLoading: boolean
  error: string | null
}

export interface CommonCodeActions {
  /** 특정 codeType만 갱신 (CRUD 후 store 즉시 반영용) */
  setCodeType: (codeType: CommonCodeType, list: CommonCodeItem[]) => void
  /** 로그아웃 · 조직 전환 시 초기화 */
  reset: () => void
}

const initialState: CommonCodeState = {
  data: {},
  isLoading: false,
  error: null,
}

export const useCommonCodeStore = create<CommonCodeState & CommonCodeActions>((set) => ({
  ...initialState,

  setCodeType: (codeType, list) => {
    set((s) => ({ data: { ...(s.data ?? {}), [codeType]: list } }))
  },

  reset: () => set(initialState),
}))

export type { CommonCodeItem, CommonCodeType }
