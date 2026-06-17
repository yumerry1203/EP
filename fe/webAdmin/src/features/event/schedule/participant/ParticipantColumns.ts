import type { ParticipantInfo } from '@/features/event/schedule/types'
import { type DataGridColumn } from '@/shared/components/data-grid'

/** `useCodeList().map` (Record<codeId, codeName>) */
type CodeLabelMap = Record<string, string>

const resolveFromMap = (map: CodeLabelMap, raw: string | null | undefined): string => {
  const key = raw ?? ''
  if (!key) return ''
  return map[key] ?? map[key.toUpperCase()] ?? ''
}

export const makeParticipantColumns = (
  positionMap: CodeLabelMap,
  dutyMap: CodeLabelMap,
): DataGridColumn<ParticipantInfo>[] => [
  { field: 'userCode', title: '구성원 코드', width: 100 },
  { field: 'nickname', title: '참가자명(별명)', width: 110, ellipsis: true },
  { field: 'orgnzName', title: '조직', width: 115 },
  {
    field: 'officePosition',
    title: '직급 / 직책',
    width: 140,
    cell: ({ dataItem }) => {
      const pstn = resolveFromMap(positionMap, dataItem.officePosition)
      const duty = resolveFromMap(dutyMap, dataItem.officeDuty)
      const parts = [pstn, duty].filter(Boolean)
      return parts.length > 0 ? parts.join(' / ') : '-'
    },
  },
]
