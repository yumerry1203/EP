import type { OrgnzMemberItem } from '@repo/api/orgnz'

import type { DataGridColumn } from '@/shared/components/data-grid'

export const ORGNZ_MEMBER_COLUMNS: DataGridColumn<OrgnzMemberItem>[] = [
  { field: 'userCode', title: '구성원 코드', width: 133 },
  {
    field: 'userName', title: '구성원명', ellipsis: true,
    cells: {
      data: (props) => (
        <span
          title={props.dataItem.userName}
          className="block overflow-hidden overflow-clip text-ellipsis whitespace-nowrap w-full text-center"
        >
          {props.dataItem.userName}
        </span>
      ),
    },
  },
  { field: 'officePosition', title: '직급', width: 133, readFormat: 'OFFICE_POSITION' },
  { field: 'officeDuty', title: '직책', width: 133, readFormat: 'OFFICE_DUTY' },
]
