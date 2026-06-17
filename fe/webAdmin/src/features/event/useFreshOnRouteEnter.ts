import { type QueryKey, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

/**
 * 행사관리 라우트 mount 시 1회: 지정한 query key prefix 들의 캐시 폐기.
 *
 * 행사 선택 진실(source of truth) 은 URL search param `eventCode`. 라우트 페이지가
 * `useEventSelectionFromSearch(search)` 를 호출해 search → store 단방향 hydrate.
 * 본 훅은 캐시 lifecycle 만 담당 (도메인 무관 — features/event 도메인 정책 훅).
 *
 * 호출처 컨벤션: `domainKeys` 는 module-level `const` 로 선언 (참조 안정성).
 * `didMountRef` 가 mount 1회 실행을 보장하므로 deps 변경에도 재실행 없음.
 *
 * 반환값: `ready` — 캐시 폐기가 완료된 후 true 로 전환.
 * TanStack Query v5 는 useSyncExternalStore 를 통해 commit 단계에서 observer 를 구독하고
 * fetch 를 즉시 시작한다. useEffect 는 paint 이후에 실행되므로 removeQueries 가 늦게
 * 실행되면 이미 시작된 fetch 를 제거해 2번 조회하는 경쟁 조건이 발생한다.
 * 소비처는 ready 가 true 일 때만 데이터 조회 컴포넌트를 마운트해 이를 방지한다.
 */
export const useFreshOnRouteEnter = (domainKeys: readonly QueryKey[]): boolean => {
  const queryClient = useQueryClient()
  const didMountRef = useRef(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (didMountRef.current) return
    didMountRef.current = true
    domainKeys.forEach((key) => {
      queryClient.removeQueries({ queryKey: key })
    })
    setReady(true)
  }, [queryClient, domainKeys])

  return ready
}
