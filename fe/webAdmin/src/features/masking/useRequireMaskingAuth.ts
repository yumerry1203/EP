/**
 * 마스킹 인증 마운트 가드 훅
 *
 * 보호 페이지/팝업의 마운트(또는 enabled false→true 전환) 시점에 1회 세션 상태를 체크하여
 * 미인증이면 글로벌 호스트(MaskingAuthHost)에 인증 팝업 트리거를 요청한다.
 *
 * 의도적으로 sessionEnabled를 의존성에 두지 않는다:
 * - TTL 만료로 revoke가 발생해도 자동 재트리거하지 않음
 * - 사용자가 닫은 팝업을 자동으로 다시 띄우면 작업 흐름을 방해
 * - 만료 후 재인증은 헤더 마스킹 토글 또는 페이지 재진입으로 처리
 *
 * 사용 예:
 *   useRequireMaskingAuth()                          // 페이지 컴포넌트 — 항상 마운트 시 체크
 *   useRequireMaskingAuth({ enabled: popupOpen })    // 팝업 — open=true 전환 시 체크
 */
import { useEffect } from 'react'

import { useMaskingSessionStore } from '@/entities/masking/store'

import { useMaskingAuthHostStore } from './maskingAuthHostStore'

interface UseRequireMaskingAuthOptions {
  /** 가드 활성 여부. 기본 true. 조건부 마운트(팝업 open 등)에서 open prop을 그대로 전달 */
  enabled?: boolean
}

export const useRequireMaskingAuth = (options?: UseRequireMaskingAuthOptions): void => {
  const { enabled = true } = options ?? {}

  useEffect(() => {
    if (!enabled) return
    const { enabled: sessionEnabled, isExpired } = useMaskingSessionStore.getState()
    if (sessionEnabled && !isExpired()) return
    useMaskingAuthHostStore.getState().request()
  }, [enabled])
}
