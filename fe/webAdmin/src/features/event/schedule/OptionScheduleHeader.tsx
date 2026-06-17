import { useCodeList } from '@repo/common-code'
import { differenceInCalendarDays, startOfDay } from 'date-fns'
import { useState } from 'react'

import { OptionApplicationStatusBadge } from '@/features/event/schedule/_shared/option-view/optionApplicationStatusBadge'
// assembly point — 옵션일정 헤더(접수 상태·D-Day) + 미응답자 자동배정 모달 통합
import { NonResponderAutoAssignModal } from '@/features/event/schedule/option-schedule/ui/popup/NonResponderAutoAssignModal'
import { ParticipantInfoRow } from '@/features/event/schedule/ParticipantInfoRow'
import type { OptionScheduleHeaderProps } from '@/features/event/schedule/types'
import { formatDate } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

const daysLeftUntilDeadline = (ymd8: string): number | null => {
  const d = formatDate.parseYYYYMMDD(ymd8)
  if (!d) return null
  return differenceInCalendarDays(startOfDay(d), startOfDay(new Date()))
}

/** 옵션일정 그룹 헤더 (접수중 D-7, 접수 대상자, 등록/수정/삭제 버튼) */
export const OptionScheduleHeader = ({
  schedule,
  scheduleDate: _scheduleDate,
  onEdit,
  onDelete,
  onRecipientInfoClick,
  sourceOptionSet,
  suppressActions = false,
}: OptionScheduleHeaderProps) => {
  const [nonResponderModalOpen, setNonResponderModalOpen] = useState(false)
  const { map: applicationStatusLabelMap } = useCodeList('OPTION_APPLICATION_STATUS')

  const dDay =
    sourceOptionSet?.applicationStatus === 'O'
      ? daysLeftUntilDeadline(sourceOptionSet.registrationDeadlineDate)
      : null
  const dDayLabel = dDay != null && dDay >= 0 ? `D-${dDay}` : null
  const showAutoAssignHint = sourceOptionSet?.requiresAutoAssignConfigYn === 'Y'
  const optionCount = sourceOptionSet?.activeItemCount ?? 4
  const activeOptionCount =
    sourceOptionSet?.activeItemCount ??
    schedule.children?.filter((child) => !child.isCanceled).length ??
    0
  const canShowAutoAssignButton = activeOptionCount >= 2

  return (
    <>
      <div className="w-full">
        {/* 접수 상태 태그 */}
        <div className="flex items-center gap-2">
          {sourceOptionSet != null ? (
            <OptionApplicationStatusBadge
              status={sourceOptionSet.applicationStatus}
              dDayLabel={dDayLabel}
              labelMap={applicationStatusLabelMap}
            />
          ) : null}
        </div>

        {/* 일정명 및 옵션일정 툴팁 */}
        <div className="mt-4 flex items-center justify-between">
          <span className="text-title-7">{schedule.title}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex h-7 cursor-help items-center justify-center gap-1 rounded-sm bg-muted pl-3 pr-2">
                <span className="text-body-8">옵션일정</span>
                <span className="text-body-6 text-primary-100">
                  {optionCount}
                  <span className="text-body-8 text-gray-3">개</span>
                </span>
                <img
                  src="/images/common/icon_tooltip_gray.svg"
                  className="h-5 w-5"
                  alt=""
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[360px]" side="bottom" align="start">
              <ul className="list-disc space-y-1 pl-3">
                <li>
                  일정별 참가 정원 설정 (필수)
                  <br />
                  일정별로 참가 정원수 입력이 가능합니다. [인원 제한 없음] 체크 시 무제한 접수가 가능해요.
                </li>
                <li>
                  미응답자 자동배정 (필수)
                  <br />
                  접수 마감일까지 사용자가 미응답일 경우, 미응답자 자동배정을 필수로 설정해 주세요.
                </li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <ParticipantInfoRow
              participantsCount={schedule.participantsCount}
              totalParticipantCount={undefined}
              isParticipantInfo={false}
              isAllTarget={sourceOptionSet?.allTargetYn === 'Y'}
              onRecipientInfoClick={suppressActions ? undefined : onRecipientInfoClick}
            />
            <div className="flex items-center gap-2">
              <img src="/images/icons/icon_clock_gray.svg" alt="시계" />
              <span className="text-body-4 text-gray-3">시간</span>
              <span className="mr-1 text-body-5 text-gray-3">{schedule.time}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!suppressActions ? (
              <div className="flex items-center gap-1">
                {canShowAutoAssignButton ? (
                  <Button
                    variant="border"
                    size="sm"
                    onClick={() => setNonResponderModalOpen(true)}
                    className="relative"
                  >
                    {showAutoAssignHint && (
                      <span
                        className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary-100"
                        aria-hidden
                      />
                    )}
                    미응답자 자동배정
                  </Button>
                ) : null}
                <Button variant="border" size="sm" onClick={onEdit}>
                  수정
                </Button>
                {onDelete != null && (
                  <Button variant="border" size="sm" onClick={onDelete}>
                    삭제
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <NonResponderAutoAssignModal
        open={nonResponderModalOpen}
        onOpenChange={setNonResponderModalOpen}
        optionScheduleNo={sourceOptionSet?.optionScheduleNo}
      />
    </>
  )
}
OptionScheduleHeader.displayName = 'OptionScheduleHeader'
