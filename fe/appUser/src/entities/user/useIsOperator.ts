import { useQuery } from '@tanstack/react-query'

import { OPERATOR_ROLES, type OperatorRole } from '@/shared/constants/roles'

import { userContextQueryOptions } from './queryOptions'

/**
 * 현재 사용자의 운영자 권한 여부.
 * `isPending` 동안 운영자 가드(`Redirect` 등) 판정을 지연하기 위해 함께 반환.
 */
export const useIsOperator = () => {
  const { data: userContext, isPending } = useQuery(userContextQueryOptions)
  const isOperator = OPERATOR_ROLES.includes(
    (userContext?.currentUser.userRole ?? '') as OperatorRole,
  )
  return { isOperator, isPending }
}
