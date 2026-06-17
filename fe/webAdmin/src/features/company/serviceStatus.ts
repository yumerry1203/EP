import type { ServiceStatusCode } from '@repo/api/client-manage'

import { type BadgeVariant } from '@/shared/ui/badge'/**
 * 회사·조직 목록/상세 공통: 이용 상태 뱃지 스타일 (프론트 전용)
 *
 * 서버 응답(`Client.serviceStatus`)은 `ServiceStatusCode`(W/A/T)이므로 키도 동일하게 맞춘다.
 * 색상 정보는 공통코드에 내려오지 않는 디자인 전용 값이라 상수로 유지.
 */
export const SERVICE_STATUS_VARIANT: Record<ServiceStatusCode, BadgeVariant> = {
  W: 'greenBorder',
  A: 'greenLight',
  T: 'disabled',
}
