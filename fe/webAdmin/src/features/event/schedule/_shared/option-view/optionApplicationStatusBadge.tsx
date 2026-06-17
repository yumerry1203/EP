import {
  OPTION_APPLICATION_STATUS_BADGE_STYLE,
  type OptionApplicationStatus,
} from '@/entities/event/optionApplicationStatusCanon'

type OptionApplicationStatusBadgeProps = {
  status: OptionApplicationStatus | undefined
  dDayLabel: string | null
  /** `useCodeList('OPTION_APPLICATION_STATUS').map` — codeId W/O/C → codeName */
  labelMap: Record<string, string>
}

/** 옵션일정 헤더 접수 상태 뱃지 — 라벨은 공통코드 map, 스타일은 canon */
export const OptionApplicationStatusBadge = ({
  status,
  dDayLabel,
  labelMap,
}: OptionApplicationStatusBadgeProps) => {
  if (status == null) {
    if (dDayLabel != null) {
      return (
        <div className="rounded-full border border-input bg-muted px-3 py-1.5 text-body-7 text-gray-1">
          <span className="text-body-6 text-primary-100">{dDayLabel}</span>
        </div>
      )
    }
    return null
  }

  const style = OPTION_APPLICATION_STATUS_BADGE_STYLE[status]
  if (style == null) return null

  const label = labelMap[status] ?? ''

  return (
    <div
      className={`rounded-full border border-input bg-muted px-3 py-1.5 ${style.textClass}`}
    >
      {label}
      {style.showDDay && dDayLabel != null && (
        <>
          {' '}
          <span className="text-body-6 text-primary-100">{dDayLabel}</span>
        </>
      )}
    </div>
  )
}
