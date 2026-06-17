import type { OrgnzMember } from '@/features/company/orgnz/types'
import type { DataGridColumn } from '@/shared/components/data-grid'

export const makeOrgnzViewMembersColumns = (
  onRemoveMember?: (id: string) => void,
): DataGridColumn<OrgnzMember>[] => [
  { field: 'userCode', title: '구성원 코드', width: 100 },
  {
    field: 'userName',
    title: '구성원명',
    width: 80,
    ellipsis: true,
  },
  { field: 'officePosition', title: '직급', width: 80, readFormat: 'OFFICE_POSITION' },
  { field: 'officeDuty', title: '직책', width: 80, readFormat: 'OFFICE_DUTY' },
  {
    field: 'delete',
    title: '삭제',
    width: 55,
    cells: {
      data: (props) => (
        <button
          type="button"
          className="flex items-center justify-center w-6 h-6 mx-auto"
          onClick={() => onRemoveMember?.(props.dataItem.id)}
          aria-label="이동 대상에서 제외"
        >
          <img
            src="/images/common/icon_trash.svg"
            alt="삭제"
            className="w-5 h-5"
          />
        </button>
      ),
    },
  },
]
