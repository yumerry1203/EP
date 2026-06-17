import { Fragment } from 'react'

import { cn } from '@/shared/lib/utils'
export type RoomAssignmentStatSegment = {
  label: string
  value: number | string
}

type RoomAssignmentStatusBannerProps = {
  title: string
  icon: string
  segments: RoomAssignmentStatSegment[]
  segmentDensity?: 'room' | 'participant'
  className?: string
}

/** 구분선 — 세로 회색 바 */
const StatDivider = () => (
  <div
    className="mx-4 h-4 w-px shrink-0 self-center bg-input"
    aria-hidden
  />
)

/**
 * 객실·인원 상단 요약 카드 — 배경 primary-10, 높이 120px (스펙 §5-2·§5-3)
 */
export const RoomAssignmentStatusBanner = ({
  title,
  icon,
  segments,
  segmentDensity = 'room',
  className,
}: RoomAssignmentStatusBannerProps) => {
  const labelValueGap = segmentDensity === 'participant' ? 'gap-6' : 'gap-3'

  return (
    <div
      className={cn(
        'flex h-[120px] w-full shrink-0 items-center gap-5 rounded-md bg-primary-10 px-8',
        className,
      )}
    >
      <img src={icon} alt="" className="w-12" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-title-8">{title}</p>
        <div className="flex w-full items-stretch">
          {segments.map((seg, i) => (
            <Fragment key={seg.label}>
              {i > 0 ? <StatDivider /> : null}
              <div
                className={cn(
                  'flex min-h-0 min-w-0 flex-1 items-center',
                  labelValueGap,
                )}
              >
                <span className="min-w-0 flex-1 text-body-4 text-gray-2">
                  {seg.label}
                </span>
                <span className="shrink-0 text-title-8">
                  {seg.value}
                </span>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}

RoomAssignmentStatusBanner.displayName = 'RoomAssignmentStatusBanner'
