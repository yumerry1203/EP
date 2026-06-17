import type { ParticipantInfo } from '@/features/event/schedule/types'
import { type DataGridColumn } from '@/shared/components/data-grid'

/** DataGrid·이중 패널 선택 키 — Target API는 userCode만 제공하므로 userCode SSOT */
export const participantRowKey = (p: ParticipantInfo): string => p.userCode

/** 목록 동기화 가드 — 배열 참조만 바뀌고 내용이 같으면 effect 재실행 방지 */
export const participantListKey = (list: ParticipantInfo[]): string =>
  list
    .map(participantRowKey)
    .sort()
    .join('\n')

/** 이름·조직 기준 참가자 목록 필터 (일반일정·옵션일정 공용) */
export const filterParticipants = (
  participants: ParticipantInfo[],
  searchName: string,
  orgnzName: string,
): ParticipantInfo[] =>
  participants.filter(
    (p) =>
      (!searchName || p.nickname.includes(searchName)) &&
      (!orgnzName || p.orgnzName === orgnzName),
  )

/** 두 Set 이 동일 원소 집합인지 — 셀렉션 변경 시 동일 Set 재할당을 막는 가드 (참가자 이중 패널 모달 공용) */
export const areSameSet = (a: Set<string>, b: Set<string>): boolean =>
  a.size === b.size && [...a].every((id) => b.has(id))

/** 좌측 선택을 우측 일정 참가자 목록에 병합 — 이동 버튼 없이 등록할 때 공용 */
export const mergeSelectedIntoSchedule = (
  scheduleParticipants: ParticipantInfo[],
  filteredAllParticipants: ParticipantInfo[],
  allSelectedIds: ReadonlySet<string>,
): ParticipantInfo[] => {
  if (allSelectedIds.size === 0) return scheduleParticipants
  const selected = filteredAllParticipants.filter((p) =>
    allSelectedIds.has(participantRowKey(p)),
  )
  const existingCodes = new Set(scheduleParticipants.map((p) => p.userCode))
  const newOnes = selected.filter((p) => !existingCodes.has(p.userCode))
  return newOnes.length === 0 ? scheduleParticipants : [...scheduleParticipants, ...newOnes]
}

/** 옵션일정 참가자 그리드 컬럼 — officePosition·officeDuty codeId를 공통코드 맵으로 resolve해 표시 */
export const makeOptionScheduleParticipantColumns = (
  officePositionMap: Record<string, string>,
  officeDutyMap: Record<string, string>,
): DataGridColumn<ParticipantInfo>[] => [
  { field: 'userCode', title: '구성원 코드', width: 100 },
  { field: 'nickname', title: '참가자명(별명)', width: 115, ellipsis: true },
  { field: 'orgnzName', title: '조직', width: 115 },
  {
    field: 'officePosition',
    title: '직급/직책',
    width: 135,
    cell: ({ dataItem }) => {
      const pos = dataItem.officePosition ? (officePositionMap[dataItem.officePosition] ?? '') : ''
      const duty = dataItem.officeDuty ? (officeDutyMap[dataItem.officeDuty] ?? '') : ''
      return [pos, duty].filter(Boolean).join('/') || '-'
    },
  },
]
