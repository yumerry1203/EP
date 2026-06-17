import type { EventParticipantListDtoV1 } from '@repo/api/event-participant'

import type { DataGridColumn } from '@/shared/components/data-grid'
import { formatPhone, formatYmd } from '@/shared/lib/format'

export const MEMBER_COLUMNS_STATIC: DataGridColumn<EventParticipantListDtoV1>[] = [
  { field: 'userCode', title: '구성원 코드', width: 120, locked: true },
  {
    field: 'nickname',
    title: '참가자명(별명)',
    width: 140,
    locked: true,
    ellipsis: true,
    className: 'text-body-4 text-gray-4',
  },
  {
    field: 'participationStatus',
    title: '참가 상태',
    width: 85,
    locked: true,
    readFormat: 'PARTICIPATION_STATUS',
  },
  { field: 'eventRole', title: '행사 권한', width: 120, locked: true, readFormat: 'EVENT_ROLE' },
  { field: 'orgnzName', title: '조직', width: 168, locked: true },
  { field: 'userRole', title: '권한', width: 120, readFormat: 'ROLE' },
  { field: 'officePosition', title: '직급', width: 80, readFormat: 'OFFICE_POSITION' },
  { field: 'officeDuty', title: '직책', width: 80, readFormat: 'OFFICE_DUTY' },
  { field: 'gender', title: '성별', width: 80, readFormat: 'GENDER' },
  { field: 'uniformInfo', title: '단체복', width: 120 },
  { field: 'email', title: '이메일주소(ID)', width: 256 },
  {
    field: 'mobileNo',
    title: '휴대전화번호',
    width: 152,
    cells: {
      data: (props) => <>{formatPhone.format(props.dataItem?.mobileNo) || '-'}</>,
    },
  },
  {
    field: 'inviteDate',
    title: '초대일',
    width: 120,
    cells: {
      data: (props) => <>{formatYmd(props.dataItem?.inviteDate)}</>,
    },
  },
  {
    field: 'inviteDeadlineDate',
    title: '초대 마감일',
    width: 120,
    cells: {
      data: (props) => <>{formatYmd(props.dataItem?.inviteDeadlineDate)}</>,
    },
  },
  {
    field: 'lastAnswerDate',
    title: '최종 답변일',
    width: 120,
    cells: {
      data: (props) => <>{formatYmd(props.dataItem?.lastAnswerDate)}</>,
    },
  },
]
