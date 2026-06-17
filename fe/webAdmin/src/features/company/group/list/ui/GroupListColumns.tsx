import type { ServiceStatusCode } from '@repo/api/client-manage'
import type { OrgnzListItem } from '@repo/api/orgnz'

import { SERVICE_STATUS_VARIANT } from '@/features/company/serviceStatus'
import type { DataGridColumn } from '@/shared/components/data-grid'
import { Badge } from '@/shared/ui/badge'

export const getGroupListColumns = (
  serviceStatus: Record<string, string>
): DataGridColumn<OrgnzListItem>[] => [
  {
    field: 'clientCode',
    title: '회사 코드',
    width: 100,
  },
  {
    field: 'clientName',
    title: '회사명',
    width: 240,
    ellipsis: true,
  },
  {
    field: 'orgnzCode',
    title: '조직 코드',
    width: 100,
  },
  {
    field: 'orgnzName',
    title: '조직명',
    width: 240,
    ellipsis: true,
  },
  {
    field: 'memberCount',
    title: '구성원 수',
    width: 80,
    cells: {
      data: (props) => {
        const v = props.dataItem.memberCount
        return `${v}명`
      },
    },
  },
  { field: 'orgnzRegDate', title: '조직 생성일', width: 120, readFormat: 'date' },
  {
    field: 'serviceStatus',
    title: '이용 상태',
    width: 80,
    cells: {
      data: (props) => {
        const raw = props.dataItem.serviceStatus
        if (raw == null || String(raw) === '') return <>-</>
        const label = serviceStatus[raw]
        if (!label) return <>-</>
        return (
          <Badge
            variant={SERVICE_STATUS_VARIANT[raw as ServiceStatusCode]}
            className="whitespace-nowrap"
          >
            {label}
          </Badge>
        )
      },
    },
  },
]
