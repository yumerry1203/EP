import type { ReactNode } from 'react'

import { cn } from '../lib/utils'

// 그리드 전용 빈 상태 설정 (컴포넌트와 같은 파일에 두어 가이드 준수)
const EMPTY_STATE_CONFIGS: Record<string, { icon: string; message: ReactNode }> = {
  event: {
    icon: '/images/common/icon_empty_event.svg',
    message: '조회 결과가 없습니다.',
  },
  calendar: {
    icon: '/images/common/icon_empty_search.svg',
    message: '조회 결과가 없습니다.',
  },
  member: {
    icon: '/images/common/icon_empty_event.svg',
    message: '등록된 구성원이 없습니다. 구성원을 초대해주세요.',
  },
  inquiry: {
    icon: '/images/common/icon_empty_inquiry.svg',
    message: '조회 결과가 없습니다.',
  },
  schedule: {
    icon: '/images/common/icon_empty_search.svg',
    message: (
      <>
        조회된 일정이 없습니다.<br />
        일정관리에서 일정을 등록하거나 조회 조건을 다시 확인해 주세요.
      </>
    ),
  },
  transport: {
    icon: '/images/common/icon_empty_transport.svg',
    message: (
      <>
      교통수단 배정관리는<br />
      행사를 선택한 후 일정별로 이용할 수 있습니다.
      </>
    ),
  },
  room: {
    icon: '/images/common/icon_empty_event.svg',
    message: '배정 인원이 없습니다.',
  },
  room2: {
    icon: '/images/common/icon_empty_room.svg',
    message: '조회 결과가 없습니다.',
  },
}

const DEFAULT_EMPTY_ICON = '/images/common/icon_empty_event.svg'
const DEFAULT_EMPTY_MESSAGE = '조회 결과가 없습니다.'

export interface DataGridEmptyProps {
  /** 빈 상태 타입 (event / member / inquiry 등) — 아이콘·문구 프리셋 */
  type?: string
  /**
   * 커스텀 문구. 지정 시 `type`의 message보다 우선.
   * `type` 없이 `message`만 넣으면 아이콘은 기본(`DEFAULT_EMPTY_ICON`) + 이 문구.
   */
  message?: ReactNode
  className?: string
}

/**
 * DataGrid 빈 상태 컨텐츠 (노레코드 행 내부에서 사용).
 * 레이아웃·여백은 DataGrid의 `data-grid-norecords` 셀 래퍼가 담당한다.
 */
export const DataGridEmpty = ({ type, message, className }: DataGridEmptyProps) => {
  const typeConfig = type ? (EMPTY_STATE_CONFIGS[type] ?? null) : null
  const finalIcon = typeConfig?.icon ?? DEFAULT_EMPTY_ICON
  const finalMessage = message ?? typeConfig?.message ?? DEFAULT_EMPTY_MESSAGE

  return (
    <div className={cn('flex min-h-[280px] flex-col items-center justify-center', className)}>
      <div className="mb-6">
        <img src={finalIcon} alt="데이터 없음" className="h-[72px] w-[72px]" />
      </div>
      <div className="text-center text-body-2 text-gray-2">{finalMessage}</div>
    </div>
  )
}

DataGridEmpty.displayName = 'DataGridEmpty'
