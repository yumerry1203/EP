/**
 * 구성원 목록·팝업용 그리드 컬럼 정의
 * SRP: 컬럼 정의만 담당. setState 등은 콜백으로 주입.
 *
 */
import type { MemberItem } from '@repo/api/member'

import {
  formatMembershipStatusDisplay,
  type MemberPermissionAction,
  resolveMemberRowActions,
} from '@/features/company/group/memberList.utils'
import { type DataGridColumn } from '@/shared/components/data-grid'
import { formatDate, formatPhone } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'

/** 메인 구성원 그리드 컬럼 (기능 버튼 클릭 시 onPermissionClick 호출) */
export const getMemberListColumns = (
  onPermissionClick: (permission: MemberPermissionAction, row: MemberItem) => void,
  statusLabelMap: Record<string, string>,
  actionPending = false,
  permissionsWidth = 274
): DataGridColumn<MemberItem>[] => [
  { field: 'userCode', title: '구성원 코드', width: 120, locked: true },
  {
    field: 'userName',
    title: '구성원명',
    width: 140,
    locked: true,
    cells: {
      data: (props) => (
        <div
          className="overflow-hidden overflow-clip text-ellipsis whitespace-nowrap text-body-4 text-gray-4"
          title={props.dataItem.userName || undefined}
        >
          {props.dataItem.userName}
        </div>
      ),
    },
  },
  { field: 'email', title: '이메일주소(ID)', width: 200, locked: true, ellipsis: true },
  {
    field: 'mobileNo',
    title: '휴대전화번호',
    width: 160,
    locked: true,
    cells: {
      data: (props) => <>{formatPhone.format(props.dataItem?.mobileNo) || '-'}</>,
    },
  },
  { field: 'userRole', title: '권한', width: 120, locked: true, readFormat: 'ROLE' },
  { field: 'orgnzName', title: '조직', width: 120, ellipsis: true },
  { field: 'gender', title: '성별', width: 80, readFormat: 'GENDER' },
  { field: 'officePosition', title: '직급', width: 80, readFormat: 'OFFICE_POSITION' },
  { field: 'officeDuty', title: '직책', width: 80, readFormat: 'OFFICE_DUTY' },
  {
    field: 'inviteDate',
    title: '초대일',
    width: 120,
    cells: {
      data: (props) => <>{formatDate.format(props.dataItem?.inviteDate, 'yyyy.MM.dd') || '-'}</>,
    },
  },
  {
    field: 'joinDate',
    title: '가입일',
    width: 120,
    cells: {
      data: (props) => <>{formatDate.format(props.dataItem?.joinDate, 'yyyy.MM.dd') || '-'}</>,
    },
  },
  {
    field: 'membershipStatus',
    title: '상태',
    width: 120,
    cells: {
      data: (props) => <>{formatMembershipStatusDisplay(props.dataItem, statusLabelMap)}</>,
    },
  },
  {
    field: 'permissions',
    title: '기능',
    width: permissionsWidth,
    cells: {
      data: (props) => (
        <div className="flex flex-wrap justify-center gap-1">
          {resolveMemberRowActions(props.dataItem).map((permission) => (
            <Button
              key={permission}
              variant="border"
              size="sm"
              disabled={actionPending}
              onClick={() => onPermissionClick(permission, props.dataItem)}
            >
              {permission}
            </Button>
          ))}
        </div>
      ),
    },
  },
]
