import type { SystemErrorType } from '@repo/api'
import type { ReactNode } from 'react'

export type SystemErrorVariantConfig = {
  iconSrc: string
  title: string
  description: ReactNode
}

export const SYSTEM_ERROR_VARIANTS: Record<SystemErrorType, SystemErrorVariantConfig> = {
  network: {
    iconSrc: '/images/common/icon_error_network.svg',
    title: '네트워크에 연결할 수 없습니다',
    description:
      '모바일 데이터 또는 Wi-Fi 연결 상태를 확인 후 다시 시도해 주세요.',
  },
  temporary: {
    iconSrc: '/images/common/icon_error_404.svg',
    title: '일시적인 오류가 발생했습니다',
    description: (
      <>
        <p className="mb-0">서비스 이용에 불편을 드려 죄송합니다.</p>
        <p>잠시 후 다시 이용해 주세요.</p>
      </>
    ),
  },
}
