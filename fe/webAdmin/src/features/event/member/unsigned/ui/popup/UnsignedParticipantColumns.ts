import type { EventUnsignedParticipantListDtoV1 } from '@repo/api/event-participant'

import type { DataGridColumn } from '@/shared/components/data-grid'

export const buildUnsignedParticipantColumns = (
  participationLabelMap: Record<string, string>,
): DataGridColumn<EventUnsignedParticipantListDtoV1>[] => [
  // ── Locked (좌측 고정) ──────────────────────────────────────────────────
  { field: 'userCode', title: '구성원 코드', width: 110, locked: 'left', ellipsis: true },
  { field: 'nickname', title: '참가자명(별명)', width: 130, locked: 'left', ellipsis: true },
  {
    field: 'participationStatus',
    title: '참가 상태',
    width: 90,
    locked: 'left',
    cell: ({ dataItem }) => participationLabelMap[dataItem.participationStatus] ?? '',
  },
  { field: 'eventRole', title: '행사 권한', width: 90, locked: 'left', readFormat: 'EVENT_ROLE' },
  { field: 'orgnzName', title: '조직', width: 120, locked: 'left', ellipsis: true },
  // ── 스크롤 영역 ────────────────────────────────────────────────────────
  { field: 'userRole', title: '권한', width: 90, readFormat: 'ROLE' },
  { field: 'officePosition', title: '직급', width: 90, readFormat: 'OFFICE_POSITION', ellipsis: true },
  { field: 'officeDuty', title: '직책', width: 90, readFormat: 'OFFICE_DUTY', ellipsis: true },
  { field: 'email', title: '이메일주소(ID)', width: 160, ellipsis: true },
  { field: 'mobileNo', title: '휴대전화번호', readFormat: 'tel', width: 130 },
  { field: 'inviteDate', title: '초대일', width: 100, readFormat: 'date' },
  { field: 'inviteDeadlineDate', title: '초대 마감일', width: 110, readFormat: 'date' },
]
