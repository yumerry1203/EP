import { useCodeList } from '@repo/common-code'
import { useMemo } from 'react'

import {
  EVENT_PROGRESS_STATUS_CODES,
  type EventProgressStatusCode,
  eventProgressStatusFromCommonCodeItem,
} from '@/entities/event/eventProgressStatusCanon'

import {
  type EventStatusFilterKey,
} from './eventStatusFilter'
const statusOrder = (c: EventProgressStatusCode) => EVENT_PROGRESS_STATUS_CODES.indexOf(c)

/** SelectEventPopup 등 진행상태 체크박스 노출 범위 */
export type EventProgressStatusCheckboxLimit = 'all' | 'partial'

/** 행사 진행상태 - 체크박스용 { key, label }[] (SelectEventPopup, limit=partial 시 all/P/IP만) */
export const useEventStatusCheckbox = (limit?: EventProgressStatusCheckboxLimit) => {
  const { data, isLoading } = useCodeList('EVENT_PROGRESS_STATUS')

  const options = useMemo((): { key: EventStatusFilterKey; label: string }[] => {
    const allOption = { key: 'all' as const, label: '전체' }

    const fromServer = data
      .map((x) => {
        const key = eventProgressStatusFromCommonCodeItem(x)
        return key ? { key, label: x.codeName } : null
      })
      .filter((x): x is { key: EventProgressStatusCode; label: string } => x !== null)
      .sort((a, b) => statusOrder(a.key) - statusOrder(b.key))

    const items = [allOption, ...fromServer]

    if (limit === 'partial') {
      return items.filter((x) => x.key === 'all' || x.key === 'P' || x.key === 'IP')
    }
    return items
  }, [data, limit])

  return { options, isLoading }
}
