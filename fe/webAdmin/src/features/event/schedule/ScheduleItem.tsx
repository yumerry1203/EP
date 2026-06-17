import { useCodeList } from '@repo/common-code'
import { getCodeIcon } from '@repo/icons/map'
import { memo, useCallback, useMemo, useState } from 'react'

import { isMoveScheduleType } from '@/features/event/schedule/constants'
import { OptionScheduleItemParticipantModal } from '@/features/event/schedule/option-schedule/ui/popup/OptionScheduleItemParticipantModal'
import { PersonnelManagementModal } from '@/features/event/schedule/participant/PersonnelManagementModal'
import { ParticipantInfoRow } from '@/features/event/schedule/ParticipantInfoRow'
import type {
  DetailItemProps,
  ScheduleItemProps,
  ScheduleNumberBadgeProps,
} from '@/features/event/schedule/types'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'

/** 상세 정보 한 줄 (아이콘 + 라벨 + 값) - ScheduleItem 전용 */
const DetailItem = ({ label, value, isCanceled = false }: DetailItemProps) => (
  <div className="flex items-center gap-6 text-gray-3">
    <div className={cn('w-12 text-body-1 shrink-0', isCanceled && 'text-gray-1 line-through')}>
      {label}
    </div>
    <div className={cn('text-body-2', isCanceled && 'text-gray-1 line-through')}>{value}</div>
  </div>
)
DetailItem.displayName = 'DetailItem'

/** 일정 번호 원형 배지 + 세로선 — 취소 일정은 `x` */
export const ScheduleNumberBadge = ({ number, isCanceled = false }: ScheduleNumberBadgeProps) => (
  <div className="flex flex-col items-center gap-3 self-stretch">
    <div
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-title-8 text-white',
        isCanceled ? 'bg-disabled-foreground2' : 'bg-primary-gradient'
      )}
    >
      {isCanceled ? <img src="/images/icons/icon_close_white.svg" alt="x" /> : number}
    </div>
    <div className="w-0.5 flex-1 bg-input" />
  </div>
)
ScheduleNumberBadge.displayName = 'ScheduleNumberBadge'

/** 일정 코드  */
export const ScheduleCode = ({ code, isCanceled }: { code: string; isCanceled: boolean }) => (
  <div className="flex items-center gap-2">
    <span className={cn('text-body-6 text-gray-1', isCanceled && 'text-gray-1 line-through')}>
      일정코드
    </span>
    <span className={cn('text-body-8', isCanceled && 'text-gray-1 line-through')}>{code}</span>
  </div>
)
ScheduleCode.displayName = 'ScheduleCode'

/** 일정 카드 한 개 (제목, 시간/장소/참가자, 액션 버튼) */
export const ScheduleItem = memo(
  ({
    schedule,
    optionOrder,
    showCanceledSchedules = true,
    showCheckbox = true,
    checkboxId,
    checked,
    onCheckedChange,
    onParticipantInfoClick,
    onEditClick,
    onDeleteClick,
    onCancelClick,
    suppressManagementChrome: suppressManagementChromeProp,
    optionScheduleNo,
  }: ScheduleItemProps) => {
    const isCanceled = schedule.isCanceled ?? false
    const hideManagementChrome =
      suppressManagementChromeProp ?? schedule.suppressManagementChrome ?? false
    const { map: scheduleType } = useCodeList('SCHEDULE_TYPE')
    const labelFromScheduleTypeCode = useCallback(
      (code: string) => scheduleType[code] ?? scheduleType[code.toUpperCase()] ?? '',
      [scheduleType]
    )

    const scheduleTagLabel = useMemo(() => {
      if (!schedule.tag) return null
      return labelFromScheduleTypeCode(schedule.tag)
    }, [schedule.tag, labelFromScheduleTypeCode])

    const ScheduleTagIcon = useMemo(
      () => (schedule.tag ? getCodeIcon('SCHEDULE_TYPE', schedule.tag) : null),
      [schedule.tag],
    )

    const hasDepthItems = Boolean(schedule.depthItems?.length)

    const visibleDepthItems = useMemo(() => {
      if (!schedule.depthItems?.length) return []
      return schedule.depthItems.filter(
        (item) => showCanceledSchedules || !(item.isCanceled ?? false)
      )
    }, [schedule.depthItems, showCanceledSchedules])

    const [openPersonnelManageModal, setOpenPersonnelManageModal] = useState(false)
    const [openOptionParticipantModal, setOpenOptionParticipantModal] = useState(false)

    const isOptionItem = hasDepthItems && schedule.optionScheduleItemNo != null

    const handleParticipantInfoClick = useCallback(() => {
      onParticipantInfoClick?.(schedule.id)
    }, [onParticipantInfoClick, schedule.id])

    const handleOpenPersonnelManageModal = useCallback(() => {
      if (isOptionItem) {
        setOpenOptionParticipantModal(true)
      } else {
        setOpenPersonnelManageModal(true)
      }
    }, [isOptionItem])

    const participantRow = (
      <div className="flex items-center gap-6">
        <div
          className={cn(
            'w-12 shrink-0 text-body-1 text-gray-3',
            isCanceled && 'text-gray-1 line-through'
          )}
        >
          참가자
        </div>
        <div className="flex min-w-0 flex-1 items-baseline gap-0">
          <span
            className={cn(
              'text-body-2 text-gray-3',
              hideManagementChrome
                ? ''
                : 'text-primary-100 underline underline-offset-2 cursor-pointer',
              isCanceled && 'text-gray-1 line-through'
            )}
            onClick={isCanceled || hideManagementChrome ? undefined : handleParticipantInfoClick}
          >
            {schedule.participantsCount}
          </span>
          <span
            className={cn(
              'text-body-2 text-gray-3',
              isCanceled && 'text-gray-1 line-through cursor-default'
            )}
          >
            명
          </span>
        </div>
      </div>
    )

    return (
      <div className="flex w-full justify-between rounded-xl bg-muted py-7 px-8 gap-6">
        <div className="flex flex-col flex-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {showCheckbox && !hideManagementChrome ? (
                <Checkbox
                  id={checkboxId}
                  disabled={isCanceled}
                  checked={checked}
                  onCheckedChange={(c) => onCheckedChange?.(c === true)}
                  className="mr-4"
                />
              ) : null}
              {isCanceled ? (
                <Badge variant="disabled2">취소</Badge>
              ) : hasDepthItems ? (
                <Badge variant="greenDeep">
                  {optionOrder != null ? `옵션 ${optionOrder}` : '옵션'}
                </Badge>
              ) : scheduleTagLabel ? (
                <Badge variant="rounded" className="gap-1">
                  {ScheduleTagIcon && <ScheduleTagIcon className="size-6 shrink-0" />}
                  {scheduleTagLabel}
                </Badge>
              ) : null}

              {/* 일정명 */}
              <span
                className={cn('text-title-7 ml-3', isCanceled && 'text-gray-1 line-through')}
              >
                {schedule.title}
              </span>
            </div>

            {!isCanceled && !hideManagementChrome ? (
              <div className="flex items-center gap-4">
                {hasDepthItems && (
                  <ParticipantInfoRow
                    participantsCount={schedule.participantsCount}
                    totalParticipantCount={schedule.maxParticipants}
                    isParticipantInfo={true}
                    onRecipientInfoClick={handleParticipantInfoClick}
                  />
                )}
                <div className="flex items-center gap-1 ml-2">
                  {openPersonnelManageModal && (
                    <PersonnelManagementModal
                      open={openPersonnelManageModal}
                      onOpenChange={setOpenPersonnelManageModal}
                      title="참가자 등록"
                      scheduleCode={schedule.scheduleCode}
                      hasTabs={!hasDepthItems}
                      showHeader={true}
                      headerItems={[
                        {
                          icon: (
                            <img
                              src="/images/icons/icon_calendar_circle.svg"
                              className="h-6 w-6"
                            />
                          ),
                          title: hasDepthItems
                            ? optionOrder != null
                              ? `옵션 ${optionOrder}`
                              : '옵션'
                            : '일정',
                          value: schedule.title,
                        },
                        {
                          icon: (
                            <img src="/images/icons/icon_clock_circle.svg" className="h-6 w-6" />
                          ),
                          title: '일정일시',
                          value: schedule.time ?? '-',
                        },
                        {
                          icon: (
                            <img
                              src="/images/icons/icon_people_circle.svg"
                              className="h-6 w-6"
                            />
                          ),
                          title: '인원',
                          value: `${schedule.participantsCount ?? 0}명`,
                        },
                      ]}
                      leftTableTitle="전체 참가자 목록"
                      rightTableTitle="일정 참가자 목록"
                      cancelText="취소"
                      confirmText="등록"
                    />
                  )}
                  {openOptionParticipantModal && (
                    <OptionScheduleItemParticipantModal
                      open={openOptionParticipantModal}
                      onOpenChange={setOpenOptionParticipantModal}
                      optionScheduleItemNo={schedule.optionScheduleItemNo}
                      optionScheduleNo={optionScheduleNo}
                      itemTitle={schedule.title}
                      itemTime={schedule.time}
                    />
                  )}
                  <Button
                    variant="border"
                    size="sm"
                    className="pl-2 pr-2"
                    onClick={handleOpenPersonnelManageModal}
                  >
                    참가자 등록
                  </Button>
                </div>
                <Button aria-label="편집" onClick={onEditClick}>
                  <img src="/images/common/icon_pencil.svg" alt="" className="h-4 w-4" />
                </Button>
                {onCancelClick ? (
                  <Button aria-label="일정 취소" onClick={onCancelClick}>
                    <img src="/images/common/icon_canceled.svg" alt="" className="h-5 w-5" />
                  </Button>
                ) : null}
                {onDeleteClick ? (
                  <Button aria-label="삭제" onClick={onDeleteClick}>
                    <img src="/images/common/icon_trash.svg" alt="" className="h-5 w-5" />
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          {hasDepthItems ? (
            <>
              {/* 옵션 일정  */}
              <div className="space-y-4">
                {visibleDepthItems.map((item, segmentIdx) => {
                  const rowCanceled = isCanceled || (item.isCanceled ?? false)
                  const DepthIcon = getCodeIcon('SCHEDULE_TYPE', item.scheduleType)
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'flex justify-between items-end',
                        segmentIdx > 0 ? 'mt-6 border-t border-input pt-6' : 'pt-6'
                      )}
                    >
                      <div className="min-w-0 flex items-start gap-4">
                        {/* 일정 태그 */}
                        <Badge
                          variant="rounded"
                          className={cn('gap-1', rowCanceled && 'text-gray-1')}
                        >
                          {DepthIcon && <DepthIcon className="size-6 shrink-0" />}
                          {labelFromScheduleTypeCode(item.scheduleType)}
                        </Badge>

                        {/* 일정 정보 */}
                        <div className="space-y-2">
                          <div className={cn(rowCanceled && 'text-gray-1 line-through')}>
                            {item.time}
                          </div>

                          {isMoveScheduleType(item.scheduleType) ? (
                            <div className="space-y-1">
                              <DetailItem
                                label="출발지"
                                value={item.departure ?? ''}
                                isCanceled={rowCanceled}
                              />
                              <DetailItem
                                label="도착지"
                                value={item.destination ?? ''}
                                isCanceled={rowCanceled}
                              />
                            </div>
                          ) : (
                            <DetailItem
                              label="장소"
                              value={item.place ?? ''}
                              isCanceled={rowCanceled}
                            />
                          )}
                        </div>
                      </div>
                      {item.scheduleCode && (
                        <div className="shrink-0">
                          <ScheduleCode code={item.scheduleCode} isCanceled={rowCanceled} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="mt-4 flex items-end justify-between">
              <div className="space-y-1">
                <DetailItem
                  label="시간"
                  value={schedule.time ?? ''}
                  isCanceled={schedule.isCanceled}
                />
                {isMoveScheduleType(schedule.tag ?? '') ? (
                  <>
                    <DetailItem
                      label="출발지"
                      value={schedule.departure ?? ''}
                      isCanceled={schedule.isCanceled}
                    />
                    <DetailItem
                      label="도착지"
                      value={schedule.destination ?? ''}
                      isCanceled={schedule.isCanceled}
                    />
                  </>
                ) : (
                  <DetailItem
                    label="장소"
                    value={schedule.location ?? ''}
                    isCanceled={schedule.isCanceled}
                  />
                )}
                {participantRow}
              </div>
              {schedule.scheduleCode && (
                <div className="shrink-0">
                  <ScheduleCode code={schedule.scheduleCode} isCanceled={isCanceled} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }
)
ScheduleItem.displayName = 'ScheduleItem'
