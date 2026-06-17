/**
 * 마스킹 세션 활성 여부 wrapper hook
 *
 * features/masking 도메인 루트의 공개 API.
 * 다른 features(예: features/company)가 `entities/masking/store`를 직접 import하면
 * `EVENT_CROSS_DOMAIN_STORE_BAN` / `COMPANY_CROSS_DOMAIN_STORE_BAN` 위반(ARCHITECTURE.md 규칙 2).
 * 이 훅을 경유하면 도메인 루트 import만 발생해 FSD 정합 유지.
 *
 * `MaskingSessionProvider`가 TTL 만료 시 자동으로 `revoke()`를 호출해 enabled=false로 만들기 때문에
 * 만료 체크는 별도로 수행하지 않고 enabled만 노출한다.
 */
import { useMaskingSessionStore } from '@/entities/masking/store'

export const useMaskingEnabled = (): boolean => useMaskingSessionStore((s) => s.enabled)
