import type { ScheduleItem } from '@/entities/event/types'

export interface DisplaySchedule extends ScheduleItem {
  displayIndex: number | null
}

/**
 * 취소 여부에 따라 displayIndex를 부여하는 변환 함수
 * 취소 항목은 displayIndex가 null
 */
export const mapScheduleForDisplay = (
  items?: ScheduleItem[],
): DisplaySchedule[] => {
  if (!items || items.length === 0) return []

  let index = 1

  return items.map((item) => {
    if (item.isCancel === true) {
      return {
        ...item,
        displayIndex: null,
      }
    }

    return {
      ...item,
      displayIndex: index++,
    }
  })
}
