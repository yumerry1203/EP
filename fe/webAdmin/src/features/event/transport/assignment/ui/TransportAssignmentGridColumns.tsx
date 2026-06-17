import { type DataGridColumn } from '@/shared/components/data-grid'

import type { TransportAssignmentAssignedRow, TransportAssignmentGridTextRow } from './transportAssignmentGridModel'
import { TransportAssignmentGridTruncatedText } from './TransportAssignmentGridTruncatedText'
const GRID_TEXT_COLUMN_SPECS_PARTICIPANT: Array<{
  field: keyof TransportAssignmentGridTextRow
  title: string
  width?: number
  truncate?: boolean
}> = [
  { field: 'userCode', title: '구성원 코드', width: 96 },
  { field: 'nickname', title: '참가자명(별명)', width: 116 },
  { field: 'orgnzName', title: '조직', width: 112 },
  { field: 'officePositionDuty', title: '직급 / 직책', width: 123 },
  { field: 'assignedInfo', title: '배정 정보', width: 84, truncate: false },
]

const GRID_TEXT_COLUMN_SPECS_ASSIGNED: Array<{
  field: keyof TransportAssignmentAssignedRow
  title: string
  width?: number
  truncate?: boolean
}> = [
  { field: 'userCode', title: '구성원 코드', width: 100 },
  { field: 'nickname', title: '참가자명(별명)', width: 120 },
  { field: 'orgnzName', title: '조직', width: 120 },
  { field: 'officePositionDuty', title: '직급 / 직책' },
]

const buildGridColumns = <T extends Record<string, unknown>>(
  specs: Array<{ field: string; title: string; width?: number; truncate?: boolean }>
): DataGridColumn<T>[] => {
  return specs.map(
    (c) =>
      ({
        field: c.field,
        title: c.title,
        ...(c.width != null ? { width: c.width } : {}),
        ellipsis: c.truncate !== false,
        className: 'px-[13px]',
        cells: {
          data: ({ dataItem }) => {
            const raw = dataItem[c.field as keyof T]
            const s = raw == null || raw === '' ? '' : String(raw)
            if (c.truncate === false) {
              return <div className="w-full min-w-0 text-center text-body-5 whitespace-nowrap">{s || '-'}</div>
            }
            return (
              <div className="w-full min-w-0 text-center">
                <TransportAssignmentGridTruncatedText text={s} className="text-body-5" />
              </div>
            )
          },
        },
      }) as DataGridColumn<T>
  )
}

export const buildParticipantGridColumns = () =>
  buildGridColumns<TransportAssignmentGridTextRow>(GRID_TEXT_COLUMN_SPECS_PARTICIPANT)

export const buildAssignedGridColumns = () =>
  buildGridColumns<TransportAssignmentAssignedRow>(GRID_TEXT_COLUMN_SPECS_ASSIGNED)
