/**
 * 공통코드 단일 조회 훅
 *
 * - data: raw CommonCodeItem[] — extension 필드 · 커스텀 로직 필요 시
 * - list: CodeListItem[]       — SelectBox / MultiSelectBox / RadioCardGroup items 바로 사용
 * - map:  Record<codeId, codeName> — 코드 → 라벨 변환 (그리드 유틸, Badge 등) · 항상 전체 반환
 *
 * @param codeType          조회할 공통코드 타입
 * @param excludeDisplayN   기본값 false — 파라미터 없으면 displayYn 'N' 포함 전체.
 *                          true 이면 displayYn === 'N' 인 항목만 제외 (list 에서)
 *
 * @example
 *   // 전체 (기본) — N 포함, 데이터그리드·map 등
 *   const { list, map } = useCodeList('GENDER')
 *
 *   // UI 셀렉터 — displayYn 'N' 제외
 *   const { list } = useCodeList('GENDER', true)
 *   <RadioCardGroup items={list} />
 */
import type { CommonCodeItem, CommonCodeType } from '@repo/api/common-code'
import { useCallback, useMemo } from 'react'

import { useCommonCodeStore } from './store'

export interface CodeListItem {
  value: string
  label: string
}

// selector에서 매 렌더마다 새 [] 반환 방지 (Zustand Object.is 비교)
const EMPTY_LIST: CommonCodeItem[] = []
const EMPTY_MAP: Record<string, string> = {}

export const useCodeList = (codeType: CommonCodeType, excludeDisplayN = false) => {
  const isLoading = useCommonCodeStore((s) => s.isLoading)
  const data = useCommonCodeStore(
    useCallback((s) => s.data?.[codeType] ?? EMPTY_LIST, [codeType])
  )

  const list = useMemo(
    (): CodeListItem[] =>
      (excludeDisplayN ? data.filter((x) => x.displayYn !== 'N') : data).map((x) => ({
        value: x.codeId,
        label: x.codeName,
      })),
    [data, excludeDisplayN]
  )

  /** codeId → codeName 변환 맵 */
  const map = useMemo(
    (): Record<string, string> =>
      data.length === 0
        ? EMPTY_MAP
        : Object.fromEntries(data.map((x) => [x.codeId, x.codeName])),
    [data]
  )

  return { data, list, map, isLoading }
}
