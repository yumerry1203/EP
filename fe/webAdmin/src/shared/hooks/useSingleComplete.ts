/**
 * SingleComplete 검색/필터 훅
 * - API 모드: onSearch 호출, debounce, suggestions·loading 상태
 * - 정적 모드: items 로컬 필터링
 */
import { useCallback, useEffect,useMemo, useRef, useState } from "react"

import {
  type NormalizedItem,
  normalizeItems,
  type SingleCompleteItem,
} from "@/shared/lib/single-complete"
import { debounce } from "@/shared/lib/utils"
export interface UseSingleCompleteOptions {
  /** 정적 아이템 (API 모드가 아닐 때) */
  items?: SingleCompleteItem[]
  /** API 검색 콜백 (API 모드) */
  onSearch?: (query: string) => Promise<SingleCompleteItem[]>
  /** debounce ms (API 모드) */
  debounceMs?: number
  /** 최소 입력 글자 수 (API 모드) */
  minChars?: number
}

export interface UseSingleCompleteResult {
  /** 정규화된 정적 items (정적 모드) */
  normalizedItems: NormalizedItem[]
  /** API 모드 suggestions (API 모드) */
  suggestions: NormalizedItem[]
  /** API 호출 중 여부 */
  loading: boolean
  /** API 모드 검색 트리거 (debounced) */
  triggerSearch: (query: string) => void
  /** suggestions 초기화 (선택/초기화 시) */
  clearSuggestions: () => void
  /** API 모드 여부 */
  isApiMode: boolean
}

export const useSingleComplete = (
  options: UseSingleCompleteOptions
): UseSingleCompleteResult => {
  const {
    items = [],
    onSearch,
    debounceMs = 300,
    minChars = 1,
  } = options

  const isApiMode = !!onSearch
  const searchIdRef = useRef(0)
  const isMountedRef = useRef(true)
  const debouncedSearchRef = useRef<ReturnType<typeof debounce> | null>(null)
  const [suggestions, setSuggestions] = useState<NormalizedItem[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const performSearch = useCallback(
    async (query: string) => {
      if (!onSearch) return
      const id = ++searchIdRef.current
      if (!isMountedRef.current) return
      setLoading(true)
      try {
        const result = await onSearch(query)
        if (!isMountedRef.current || id !== searchIdRef.current) return
        setSuggestions(normalizeItems(result ?? []))
      } catch {
        if (isMountedRef.current && id === searchIdRef.current) setSuggestions([])
      } finally {
        if (isMountedRef.current && id === searchIdRef.current) setLoading(false)
      }
    },
    [onSearch]
  )

  // performSearch 또는 debounceMs 변경 시 이전 pending 타이머를 cancel 후 새 함수 생성
  useEffect(() => {
    const fn = debounce((q: unknown) => {
      if (typeof q === "string") void performSearch(q)
    }, debounceMs)
    debouncedSearchRef.current = fn
    return () => { fn.cancel() }
  }, [performSearch, debounceMs])

  const triggerSearch = useCallback(
    (query: string) => {
      if (query.trim().length >= minChars) {
        debouncedSearchRef.current?.(query.trim())
      } else {
        setSuggestions([])
      }
    },
    [minChars]
  )

  const clearSuggestions = useCallback(() => {
    setSuggestions([])
  }, [])

  const normalizedItems = useMemo(
    () => normalizeItems(items),
    [items]
  )

  return {
    normalizedItems,
    suggestions,
    loading,
    triggerSearch,
    clearSuggestions,
    isApiMode,
  }
}
