import { useAuthStore } from '@/entities/auth/store'

/** 현재 사용자의 역할이 서비스 운영사(O)인지 여부 */
export const useIsServiceOperator = () => {
  const userRole = useAuthStore((s) => s.user?.userRole)
  return userRole === 'O'
}
