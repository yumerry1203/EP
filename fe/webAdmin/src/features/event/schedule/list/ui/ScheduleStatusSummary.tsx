import { cn } from '@/shared/lib/utils'

import { useScheduleDashboard } from '../useScheduleDashboard'
const STATUSES = [
  { id: 'total', label: '전체일정', key: 'totalScheduleCount' as const },
  { id: 'pending', label: '참가자 등록 대기', key: 'participantPendingCount' as const },
  { id: 'completed', label: '참가자 등록 완료', key: 'participantCompletedCount' as const },
  { id: 'canceled', label: '공유 후 취소', key: 'cancelledAfterShareCount' as const },
]

export const ScheduleStatusSummary = () => {
  const { data } = useScheduleDashboard()

  return (
    <div className="space-y-4">
      <h2 className="text-title-6">일정상태</h2>
      <div className="flex rounded-xl bg-primary-10 pb-8 pt-8">
        {STATUSES.map((status, index) => (
          <div
            key={status.id}
            className={cn(
              'flex-1 pl-8 pr-8',
              index < STATUSES.length - 1 && 'border-r border-gray-3/20'
            )}
          >
            <div className="flex flex-col space-y-5">
              <span className="text-body-2 text-gray-3">{status.label}</span>
              <div className="flex items-center justify-between">
                <img
                  src={`/images/common/icon_schedule_${status.id}.svg`}
                  alt={status.label}
                  className="h-12 w-12"
                />
                <span className="text-title-3">{data?.[status.key] ?? 0}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

ScheduleStatusSummary.displayName = 'ScheduleStatusSummary'
