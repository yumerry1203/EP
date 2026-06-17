import type { Client, ServiceStatusCode } from '@repo/api/client-manage'
import type { CommonCodeItem } from '@repo/api/common-code'

import { SERVICE_STATUS_VARIANT } from '@/features/company/serviceStatus'
import { type DataGridColumn } from '@/shared/components/data-grid'
import { formatBizRegNo } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
export const getCompanyInfoColumns = (
  serviceStatusData: CommonCodeItem[]
): DataGridColumn<Client>[] => [
  {
    field: 'clientCode',
    title: '회사 코드',
    width: 100,
  },
  {
    field: 'clientName',
    title: '회사명',
    ellipsis: true,
    width: 360,
  },
  {
    field: 'representativeName',
    title: '대표자 성명',
    width: 90,
  },
  {
    field: 'bizRegNo',
    title: '사업자등록번호',
    width: 130,
    cells: {
      data: (props) => <>{formatBizRegNo.format(props.dataItem?.bizRegNo) || '-'}</>,
    },
  },
  { field: 'representativeTelephoneNumber', title: '대표전화번호', width: 160, readFormat: 'tel' },
  { field: 'clientStartDate', title: '서비스 신청일', width: 120, readFormat: 'date' },
  { field: 'serviceStartDate', title: '이용 시작일', width: 120, readFormat: 'date' },
  { field: 'serviceEndDate', title: '이용 종료일', width: 120, readFormat: 'date' },
  {
    field: 'serviceStatus',
    title: '이용 상태',
    width: 80,
    cells: {
      data: (props) => {
        const raw = props.dataItem.serviceStatus
        if (raw == null || String(raw) === '') return <>-</>
        const match = serviceStatusData.find((x) => x.codeId === raw)
        if (match == null) return <>-</>
        return (
          <Badge
            variant={SERVICE_STATUS_VARIANT[match.codeId as ServiceStatusCode]}
            className="whitespace-nowrap"
          >
            {match.codeName}
          </Badge>
        )
      },
    },
  },
]
