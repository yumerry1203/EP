import { usePermissions } from '@/entities/auth/usePermissions'
import { useEventSelectionStore } from '@/entities/event/store'

/**
 * 행사 하위 도메인(transport·member·room 등)의 조직 옵션/트리 스코핑 공통 훅.
 *
 * 모든 event 도메인 페이지는 진입 시 행사를 선택하고(`useEventSelectionFromSearch`가
 * getEvent `clientNo`를 store `selectedEventClientNo`로 hydrate) 그 행사의 참가자/조직을 다룬다.
 * 따라서 조직 목록/트리는 **선택된 행사의 주관 회사**로 좁혀야 한다.
 *
 * 서버 정본: 회사 스코핑(`targetClientNo`)은 **OWNER(O)만 cross-client**, 그 외 권한은
 * 토큰(헤더) 회사로 강제(입력 무시). 따라서 OWNER에게만 선택 행사 회사를 전달하고,
 * 그 외 권한은 `undefined`(서버가 토큰 회사로 강제)를 반환한다.
 *
 * @returns OWNER면 선택된 행사의 회사 PK(미로드 시 undefined), 그 외 권한은 undefined
 */
export const useEventScopedClientNo = (): number | undefined => {
  const selectedEventClientNo = useEventSelectionStore((s) => s.selectedEventClientNo)
  const { hasRole } = usePermissions()
  return hasRole('O') ? (selectedEventClientNo ?? undefined) : undefined
}
