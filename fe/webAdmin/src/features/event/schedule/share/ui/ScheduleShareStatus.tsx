import { Button } from '@/shared/ui/button'

interface ScheduleShareToolbarProps {
  isShared: boolean
  onShare: () => void
  isSharing?: boolean
}

/** 일정 공유 버튼 / 공유 완료 표시 (행사 선택 행 우측) */
export const ScheduleShareToolbar = ({
  isShared,
  onShare,
  isSharing = false,
}: ScheduleShareToolbarProps) =>
  !isShared ? (
    <Button
      variant="secondary"
      size="lg"
      className="w-[100px]"
      onClick={onShare}
      disabled={isSharing}
    >
      {isSharing ? '공유 중...' : '일정 공유'}
    </Button>
  ) : (
    <div className="flex items-center rounded-md bg-muted px-5 py-3.5 text-body-1 text-gray-1">
      일정 공유 완료
    </div>
  )

ScheduleShareToolbar.displayName = 'ScheduleShareToolbar'

interface ScheduleShareSyncedBannerProps {
  isShared: boolean
  sharedDate: string | null
}

export const ScheduleShareSyncedBanner = ({
  isShared,
  sharedDate,
}: ScheduleShareSyncedBannerProps) => {
  if (!isShared || !sharedDate) return null

  return (
    <div className="flex items-center justify-between rounded-md bg-muted px-4 py-2">
      <div className="flex items-center gap-2">
        <img
          src="/images/common/icon_tooltip_gray2.svg"
          alt="일정 공유 완료"
          className="h-6 w-6"
        />
        <span className="text-body-4 text-gray-2">
          해당 행사 일정은 참가자 앱에 공유 중이며, 변경 사항은 자동으로 동기화 됩니다.
        </span>
      </div>
      <span className="text-body-5 text-gray-1">{sharedDate}</span>
    </div>
  )
}

ScheduleShareSyncedBanner.displayName = 'ScheduleShareSyncedBanner'
