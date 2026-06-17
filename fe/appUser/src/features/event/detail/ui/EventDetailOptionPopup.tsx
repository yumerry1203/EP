import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'
import * as React from 'react'

import { eventOptionScheduleSetToSelectData } from '@/entities/event/optionScheduleSelect'
import { OptionScheduleSelectPopup } from '@/entities/event/ui/OptionScheduleSelectPopup'

export interface EventDetailOptionPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 옵션일정 세트 (scheduleData에서 추출) */
  optionSet: EventOptionScheduleSetListItem | null
  /** 현재 선택된 optionScheduleItemNo (0이면 미선택) */
  selectedItemNo: number
  /** 선택 완료 콜백 */
  onConfirm: (optionScheduleCode: string, optionScheduleItemNo: number) => void
}

/**
 * 행사 상세 — 옵션일정 선택하기.
 *
 * 화면은 공유 컴포넌트 `OptionScheduleSelectPopup` 을 사용하고,
 * 데이터(EventScheduleDateGroup 옵션세트)만 정규화해 주입한다.
 */
export const EventDetailOptionPopup = ({
  open,
  onOpenChange,
  optionSet,
  selectedItemNo,
  onConfirm,
}: EventDetailOptionPopupProps) => {
  const data = React.useMemo(
    () => (optionSet ? eventOptionScheduleSetToSelectData(optionSet) : null),
    [optionSet],
  )

  return (
    <OptionScheduleSelectPopup
      open={open}
      onOpenChange={onOpenChange}
      data={data}
      selectedItemNo={selectedItemNo}
      onConfirm={(optionScheduleItemNo) => {
        if (optionSet) onConfirm(optionSet.optionScheduleCode, optionScheduleItemNo)
        onOpenChange(false)
      }}
    />
  )
}

EventDetailOptionPopup.displayName = 'EventDetailOptionPopup'
