import { useAuthStore } from '@/entities/auth/store'
import { usePermissions } from '@/entities/auth/usePermissions'
import { useOrgnzTree } from '@/entities/company/orgnz/useOrgnzTree'

/**
 * 조직 트리 조회 wrapper.
 * - `overrideClientNo` 가 있으면 해당 회사 트리를 우선 조회 (예: OWNER 가 회사 정보 → 조직관리에서 URL `clientNo` 로 다른 회사를 선택한 경우)
 * - 없으면 OWNER('O') 는 헤더에서 선택된 `currentClient.clientNo` 를 default scope 으로,
 *   그 외 역할은 JWT 기준(미전달) 으로 조회.
 *
 * `useOrgnzTree` 본체에 두지 않는 이유: `entities/company/orgnz` →
 * `entities/auth` 크로스 entity import 가 ESLint 로 차단됨. features 레이어에서 합성.
 */
export const useScopedOrgnzTree = (overrideClientNo?: number) => {
  const currentClientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const { hasRole } = usePermissions()
  const clientNo = overrideClientNo ?? (hasRole('O') ? currentClientNo : undefined)
  return useOrgnzTree(clientNo)
}
