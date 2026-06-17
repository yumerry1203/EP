import type { EventOptionScheduleSetListItem, EventOptionScheduleSetListItemItem, ScheduleListItem } from '@repo/api/schedule'
import { Plus } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { memo, useCallback, useMemo } from 'react'

import {
  buildScheduleFromOptionSet,
  mapOptionSetItemListToChildSchedules,
} from '@/features/event/schedule/_shared/option-view/optionSetView.utils'
import { buildMergedDayRows } from '@/features/event/schedule/list/buildMergedDayRows'
import { collectBulkSelection, filterSchedules } from '@/features/event/schedule/list/scheduleListSelection.utils'
import { OptionScheduleHeader } from '@/features/event/schedule/OptionScheduleHeader'
import {
  ScheduleItem,
  ScheduleNumberBadge,
} from '@/features/event/schedule/ScheduleItem'
import type { Schedule, ScheduleDate } from '@/features/event/schedule/types'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

export type ScheduleDayContentProps = {
  scheduleDate: ScheduleDate
  showCanceledSchedules: boolean
  isShared: boolean
  /** `selectedByDate[scheduleDate.id]` — 이 날짜의 선택된 일정 id 집합 */
  selectedSet: Set<string>
  setSelectedByDate: Dispatch<SetStateAction<Record<string, Set<string>>>>
  toggleSchedule: (dateId: string, scheduleId: string) => void
  handleOpenOptionScheduleSet: (selectedDate: ScheduleDate, optionScheduleNo?: number) => void
  handleAdminNoticeClick: (schedule: Schedule) => void
  handlePublicNoticeClick: (schedule: Schedule) => void
  handleParticipantInfoClick: (id: string, scheduleDate: ScheduleDate, fallback?: Schedule) => void
  handleEditSchedule: (schedule: Schedule, selectedDate: ScheduleDate) => void
  handleAddOptionSchedule: (
    selectedDate: ScheduleDate,
    optionScheduleNo: number,
    optionSetName?: string,
  ) => void
  handleOptionScheduleRecipientInfo: (schedule: Schedule) => void
  handleDeleteSchedule: (rawItem: ScheduleListItem) => void
  /** 공유 후 선택 일반 일정 다건 취소 (옵션일정은 개별 카드 취소이므로 제외) */
  handleCancelSchedule: (
    selectedSet: Set<string>,
    optionScheduleIdSet: Set<string>,
    scheduleCodeById: Map<string, string>,
  ) => Promise<boolean>
  handleDeleteOptionScheduleItem: (item: EventOptionScheduleSetListItemItem) => void
  handleCancelOptionScheduleItem: (item: EventOptionScheduleSetListItemItem) => void
  handleDeleteOptionScheduleSet: (set: EventOptionScheduleSetListItem) => void
  handleFullParticipation: (
    selectedSet: Set<string>,
    optionScheduleIdSet: Set<string>,
    scheduleCodeById: Map<string, string>,
  ) => Promise<boolean>
}

/** AccordionContent 본문. `React.memo` + 내부 `useMemo`로 렌더 최소화 */
export const ScheduleDayContent = memo(function ScheduleDayContent({
  scheduleDate,
  showCanceledSchedules,
  isShared,
  selectedSet,
  setSelectedByDate,
  toggleSchedule,
  handleOpenOptionScheduleSet,
  handleAdminNoticeClick,
  handlePublicNoticeClick,
  handleParticipantInfoClick,
  handleEditSchedule,
  handleAddOptionSchedule,
  handleOptionScheduleRecipientInfo,
  handleDeleteSchedule,
  handleCancelSchedule,
  handleDeleteOptionScheduleItem,
  handleCancelOptionScheduleItem,
  handleDeleteOptionScheduleSet,
  handleFullParticipation,
}: ScheduleDayContentProps) {
  const optionItemActionProps = useCallback(
    (rawOptItem: EventOptionScheduleSetListItemItem | undefined) => ({
      onDeleteClick:
        rawOptItem != null && !isShared
          ? () => handleDeleteOptionScheduleItem(rawOptItem)
          : undefined,
      onCancelClick:
        rawOptItem != null && isShared && rawOptItem.cancelYn !== 'Y'
          ? () => handleCancelOptionScheduleItem(rawOptItem)
          : undefined,
    }),
    [isShared, handleDeleteOptionScheduleItem, handleCancelOptionScheduleItem],
  )
  const merged = useMemo(
    () =>
      buildMergedDayRows(
        filterSchedules(scheduleDate.schedules, showCanceledSchedules),
        scheduleDate.optionScheduleSets,
      ),
    [scheduleDate.schedules, scheduleDate.optionScheduleSets, showCanceledSchedules],
  )

  // optionSet 행의 자식 일정(map+filter)과 itemNo→raw item 조회 맵을 렌더 루프 밖에서 1회 계산.
  // 렌더마다 mapOptionSetItemListToChildSchedules 가 새 객체를 만들고 itemList.find 를 O(n) 반복하던
  // 핫스팟 제거 + child 참조 안정화.
  const optionSetDataByNo = useMemo(() => {
    const map = new Map<
      number,
      { children: Schedule[]; rawItemByNo: Map<number, EventOptionScheduleSetListItemItem> }
    >()
    for (const row of merged) {
      if (row.kind === 'optionSet') {
        const rawItemByNo = new Map<number, EventOptionScheduleSetListItemItem>()
        for (const it of row.optionSet.itemList) {
          if (it.optionScheduleItemNo != null) rawItemByNo.set(it.optionScheduleItemNo, it)
        }
        map.set(row.optionSet.optionScheduleNo, {
          children: filterSchedules(
            mapOptionSetItemListToChildSchedules(row.optionSet),
            showCanceledSchedules,
          ),
          rawItemByNo,
        })
      }
    }
    return map
  }, [merged, showCanceledSchedules])

  const { bulkSelectIds, optionScheduleIdSet, scheduleCodeById } = useMemo(
    () => collectBulkSelection(merged, showCanceledSchedules, isShared),
    [merged, showCanceledSchedules, isShared],
  )

  const selectAllRowChecked =
    bulkSelectIds.length > 0 && bulkSelectIds.every((id) => selectedSet.has(id))

  // 이 날짜에 바인딩된 안정적 콜백
  const onSelectAll = useCallback(
    (c: boolean | 'indeterminate') => {
      setSelectedByDate((prev) => ({
        ...prev,
        [scheduleDate.id]: c === true ? new Set(bulkSelectIds) : new Set<string>(),
      }))
    },
    [setSelectedByDate, scheduleDate.id, bulkSelectIds],
  )

  const onToggleSchedule = useCallback(
    (scheduleId: string) => toggleSchedule(scheduleDate.id, scheduleId),
    [scheduleDate.id, toggleSchedule],
  )

  const onOpenOptionScheduleSet = useCallback(
    (optionScheduleNo?: number) => handleOpenOptionScheduleSet(scheduleDate, optionScheduleNo),
    [scheduleDate, handleOpenOptionScheduleSet],
  )

  const onAddOptionSchedule = useCallback(
    (optionScheduleNo: number, optionSetName?: string) =>
      handleAddOptionSchedule(scheduleDate, optionScheduleNo, optionSetName),
    [scheduleDate, handleAddOptionSchedule],
  )

  const onParticipantInfoClick = useCallback(
    (id: string, fallback?: Schedule) => handleParticipantInfoClick(id, scheduleDate, fallback),
    [scheduleDate, handleParticipantInfoClick],
  )

  const onFullParticipation = useCallback(async () => {
    const applied = await handleFullParticipation(selectedSet, optionScheduleIdSet, scheduleCodeById)
    // 적용 완료 시 이 날짜의 선택 체크박스 해제
    if (applied) {
      setSelectedByDate((prev) => ({ ...prev, [scheduleDate.id]: new Set<string>() }))
    }
  }, [
    handleFullParticipation,
    selectedSet,
    optionScheduleIdSet,
    scheduleCodeById,
    setSelectedByDate,
    scheduleDate.id,
  ])

  const onCancelSelected = useCallback(async () => {
    const applied = await handleCancelSchedule(selectedSet, optionScheduleIdSet, scheduleCodeById)
    // 취소 완료 시 이 날짜의 선택 체크박스 해제
    if (applied) {
      setSelectedByDate((prev) => ({ ...prev, [scheduleDate.id]: new Set<string>() }))
    }
  }, [
    handleCancelSchedule,
    selectedSet,
    optionScheduleIdSet,
    scheduleCodeById,
    setSelectedByDate,
    scheduleDate.id,
  ])

  if (merged.length === 0) {
    return (
      <div className="space-y-1 rounded-xl bg-muted p-7 text-center">
        <div className="text-body-1 text-gray-1">아직 등록된 일정이 없습니다.</div>
        <div className="flex items-center justify-center gap-2 text-body-5 text-gray-1">
          <div
            className="flex items-center justify-center gap-1 rounded-sm bg-point-gray px-3 py-1 text-body-6 text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
            일정추가
          </div>
          <span className="text-body-1 text-gray-1">
            버튼을 눌러 첫 일정을 등록해 주세요.
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {bulkSelectIds.length > 0 ? (
        <div className="flex items-center gap-3">
          <Checkbox
            id={`select-all-${scheduleDate.id}`}
            checked={selectAllRowChecked}
            onCheckedChange={onSelectAll}
          />
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="border"
              size="sm"
              className="pl-3 pr-3 disabled:!bg-white disabled:!border-input"
              disabled={selectedSet.size === 0}
              onClick={() => void onFullParticipation()}
            >
              전체 참가
            </Button>
            {isShared ? (
              <Button
                type="button"
                variant="border"
                size="sm"
                className="pl-3 pr-3 disabled:!bg-white disabled:!border-input"
                disabled={selectedSet.size === 0}
                onClick={() => void onCancelSelected()}
              >
                일정 취소
              </Button>
            ) : null}
            <Tooltip>
              <TooltipTrigger asChild>
                <img
                  src="/images/common/icon_tooltip_gray.svg"
                  className="h-6 w-6 cursor-help"
                />
              </TooltipTrigger>
              <TooltipContent
                className="max-w-[360px]"
                side="bottom"
                align="start"
              >
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    전체 참가 : 선택한 일정의 참가자를 행사 인원 전체로 적용합니다.
                  </li>
                  {isShared && (
                  <li>
                    일정 취소 : 일정 공유 후 이용 가능하며, 취소로 변경 시 행사 참가자에게도
                    취소 일정으로 자동 공유됩니다.
                  </li>
                  )}
                </ul>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      ) : null}

      <div className="space-y-6">
        {(() => {
          let activeScheduleNo = 0
          return merged.map((row) => {
            const rowIsCanceled =
              row.kind === 'optionSet' ? false : Boolean(row.schedule.isCanceled)
            const n = rowIsCanceled ? activeScheduleNo : ++activeScheduleNo

            if (row.kind === 'optionSet') {
              const parentOptSchedule = buildScheduleFromOptionSet(row.optionSet)
              const optionSetData = optionSetDataByNo.get(row.optionSet.optionScheduleNo)
              const optionChildren = optionSetData?.children ?? []
              const nextOptionNo = optionChildren.length + 1
              return (
                <div
                  key={`opt-set-${row.optionSet.optionScheduleNo}`}
                  className="space-y-6"
                >
                  <div className="flex items-start gap-4">
                    <ScheduleNumberBadge number={n} isCanceled={false} />
                    <div className="flex w-full min-w-0 flex-col gap-4">
                      <OptionScheduleHeader
                        schedule={parentOptSchedule}
                        scheduleDate={scheduleDate}
                        sourceOptionSet={row.optionSet}
                        onEdit={() =>
                          onOpenOptionScheduleSet(row.optionSet.optionScheduleNo)
                        }
                        onRecipientInfoClick={() =>
                          handleOptionScheduleRecipientInfo(parentOptSchedule)
                        }
                        onDelete={
                          !isShared
                            ? () => handleDeleteOptionScheduleSet(row.optionSet)
                            : undefined
                        }
                      />
                      {optionChildren.map((child, optionIdx) => {
                        const itemNo = child.optionScheduleItemNo
                        const rawOptItem =
                          itemNo != null ? optionSetData?.rawItemByNo.get(itemNo) : undefined
                        return (
                          <ScheduleItem
                            key={child.id}
                            schedule={child}
                            optionOrder={optionIdx + 1}
                            showCanceledSchedules={showCanceledSchedules}
                            showCheckbox={isShared}
                            checkboxId={`option-api-${row.optionSet.optionScheduleNo}-${child.id}`}
                            optionScheduleNo={row.optionSet.optionScheduleNo}
                            checked={selectedSet.has(child.id)}
                            onCheckedChange={() => onToggleSchedule(child.id)}
                            onAdminNoticeClick={handleAdminNoticeClick}
                            onPublicNoticeClick={handlePublicNoticeClick}
                            onParticipantInfoClick={(id) =>
                              onParticipantInfoClick(id, child)
                            }
                            onEditClick={() => handleEditSchedule(child, scheduleDate)}
                            {...optionItemActionProps(rawOptItem)}
                          />
                        )
                      })}
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <Button
                      variant="secondary"
                      size="default"
                      onClick={() =>
                        onAddOptionSchedule(
                          row.optionSet.optionScheduleNo,
                          row.optionSet.optionScheduleName
                        )
                      }
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      {nextOptionNo === 1 ? '옵션 추가' : `옵션 ${nextOptionNo} 추가`}
                    </Button>
                  </div>
                </div>
              )
            }

            const schedule = row.schedule
            const isOptionSchedule = schedule.isOptionSchedule ?? false
            const hasChildren =
              isOptionSchedule && schedule.children && schedule.children.length > 0
            if (hasChildren) {
              const optionChildren = filterSchedules(
                schedule.children ?? [],
                showCanceledSchedules
              )
              const nextOptionNo = optionChildren.length + 1
              return (
                <div key={schedule.id} className="space-y-6">
                  <div className="flex items-start gap-4">
                    <ScheduleNumberBadge
                      number={n}
                      isCanceled={schedule.isCanceled}
                    />
                    <div className="flex w-full flex-col gap-4">
                      <OptionScheduleHeader
                        schedule={schedule}
                        scheduleDate={scheduleDate}
                        sourceOptionSet={schedule.sourceOptionSet}
                        suppressActions={Boolean(schedule.suppressManagementChrome)}
                        onEdit={
                          schedule.suppressManagementChrome
                            ? undefined
                            : () =>
                                onOpenOptionScheduleSet(
                                  schedule.sourceOptionSet?.optionScheduleNo
                                )
                        }
                        onRecipientInfoClick={
                          schedule.suppressManagementChrome
                            ? undefined
                            : () => handleOptionScheduleRecipientInfo(schedule)
                        }
                        onDelete={undefined}
                      />
                      {optionChildren.map((child, optionIdx) => {
                        const itemNo = child.optionScheduleItemNo
                        const rawOptItem = itemNo != null
                          ? schedule.sourceOptionSet?.itemList?.find((it) => it.optionScheduleItemNo === itemNo)
                          : undefined
                        return (
                          <ScheduleItem
                            key={child.id}
                            schedule={child}
                            optionOrder={optionIdx + 1}
                            showCanceledSchedules={showCanceledSchedules}
                            showCheckbox={isShared && !child.suppressManagementChrome}
                            checkboxId={`option-${child.id}`}
                            optionScheduleNo={schedule.sourceOptionSet?.optionScheduleNo}
                            checked={selectedSet.has(child.id)}
                            onCheckedChange={() => onToggleSchedule(child.id)}
                            onAdminNoticeClick={handleAdminNoticeClick}
                            onPublicNoticeClick={handlePublicNoticeClick}
                            onParticipantInfoClick={(id) =>
                              onParticipantInfoClick(id, child)
                            }
                            onEditClick={
                              schedule.suppressManagementChrome
                                ? undefined
                                : () => handleEditSchedule(child, scheduleDate)
                            }
                            {...(schedule.suppressManagementChrome
                              ? {}
                              : optionItemActionProps(rawOptItem))}
                          />
                        )
                      })}
                    </div>
                  </div>
                  {!schedule.suppressManagementChrome ? (
                  <div className="flex justify-center">
                    <Button
                      variant="secondary"
                      size="default"
                      onClick={() => {
                        const m = /^opt-set-(\d+)$/.exec(schedule.id)
                        if (m) {
                          onAddOptionSchedule(Number(m[1]), schedule.title)
                        }
                      }}
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      {nextOptionNo === 1 ? '옵션 추가' : `옵션 ${nextOptionNo} 추가`}
                    </Button>
                  </div>
                  ) : null}
                </div>
              )
            }

            const rawItem = schedule._rawItem
            return (
              <div key={schedule.id} className="flex items-start gap-4">
                <ScheduleNumberBadge
                  number={n}
                  isCanceled={schedule.isCanceled}
                />
                <ScheduleItem
                  schedule={schedule}
                  showCanceledSchedules={showCanceledSchedules}
                  checkboxId={`schedule-${schedule.id}`}
                  checked={selectedSet.has(schedule.id)}
                  onCheckedChange={() => onToggleSchedule(schedule.id)}
                  onAdminNoticeClick={handleAdminNoticeClick}
                  onPublicNoticeClick={handlePublicNoticeClick}
                  onParticipantInfoClick={(id) => onParticipantInfoClick(id)}
                  onEditClick={() => handleEditSchedule(schedule, scheduleDate)}
                  onDeleteClick={
                    rawItem
                      ? isShared
                        ? undefined
                        : () => handleDeleteSchedule(rawItem)
                      : undefined
                  }
                />
              </div>
            )
          })
        })()}
      </div>
    </div>
  )
})
