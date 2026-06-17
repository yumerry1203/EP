import { useFocusEffect } from 'expo-router'
import { useCallback, useRef } from 'react'

/**
 * Bottom Tab 재진입(=재포커스) 시 refetch 를 호출한다.
 *
 * `useQuery` 의 첫 fetch 와 중복되지 않도록 **첫 포커스는 스킵**한다.
 * 이후 재포커스에서만 `refetches` 를 차례로 호출.
 *
 * 사용처: features/today, features/events, features/myinfo, features/noti — Bottom Tab 화면 공통.
 *
 * @param refetches  포커스 시 호출할 refetch 함수 배열 (단일은 `[refetch]`)
 * @param enabled    false 면 재진입에서도 호출하지 않음 (탭별 `enabled` 분기 등)
 */
export const useRefetchOnRefocus = (
  refetches: readonly (() => unknown)[],
  enabled = true,
) => {
  const hasSkippedFirstRef = useRef(false)
  const refetchesRef = useRef(refetches)
  const enabledRef = useRef(enabled)
  refetchesRef.current = refetches
  enabledRef.current = enabled

  useFocusEffect(
    useCallback(() => {
      if (!hasSkippedFirstRef.current) {
        hasSkippedFirstRef.current = true
        return
      }
      if (!enabledRef.current) return
      refetchesRef.current.forEach((r) => void r())
    }, []),
  )
}
