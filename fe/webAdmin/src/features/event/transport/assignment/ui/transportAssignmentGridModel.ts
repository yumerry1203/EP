/**
 * 교통수단 인원 배정 그리드 — 타입·맵핑 전용(React/Fast refresh 분리)
 */

/** 일정 참가자 그리드 행(배정정보 열 포함) */
export type TransportAssignmentGridTextRow = {
  userClientNo: number
  userCode: string
  nickname: string
  orgnzName: string
  officePositionDuty: string
  assignedInfo: string
}

/** 배정 인원 그리드 — 배정정보 열 없음 */
export type TransportAssignmentAssignedRow = Omit<TransportAssignmentGridTextRow, 'assignedInfo'>

export const toOfficePositionDuty = (
  row: {
    officePosition?: string | null
    officeDuty?: string | null
  },
  officePosition: Record<string, string>,
  officeDuty: Record<string, string>,
) => {
  const position = row.officePosition ? (officePosition[row.officePosition] ?? '') : ''
  const duty = row.officeDuty ? (officeDuty[row.officeDuty] ?? '') : ''
  return [position, duty].filter(Boolean).join('/')
}

export const toAssignedInfo = (row: {
  assignedTransportName?: string | null
}) => {
  return row.assignedTransportName ?? ''
}
