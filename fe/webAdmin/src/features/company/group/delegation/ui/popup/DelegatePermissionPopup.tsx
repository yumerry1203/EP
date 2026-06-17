/**
 * 대표권한위임 팝업
 * - 후보 목록은 팝업 오픈 시 useDelegatePermissionSearch가 API로 조회
 * - 마스킹된 동명이인을 구별할 수 있도록 DataGrid(라디오 단일 선택)로 노출
 *   (구성원 코드·조직·직급·직책으로 식별 → 라디오 선택 후 [변경])
 */
import type { RepresentativeDelegationCandidate } from '@repo/api/user-manage'
import { useEffect, useState } from 'react'

import {
  DataGrid,
  type DataGridColumn,
  type DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { Popup } from '@/shared/ui/popup'

/** 다른 구성원 그리드(MemberListColumns)와 동일한 컬럼 타이틀·readFormat */
const DELEGATE_CANDIDATE_COLUMNS: DataGridColumn<RepresentativeDelegationCandidate>[] = [
  { field: 'userCode', title: '구성원 코드', width: 130 },
  { field: 'userName', title: '구성원명', width: 120, ellipsis: true },
  { field: 'orgnzName', title: '조직', width: 150, ellipsis: true },
  { field: 'officePosition', title: '직급', width: 100, readFormat: 'OFFICE_POSITION' },
  { field: 'officeDuty', title: '직책', width: 100, readFormat: 'OFFICE_DUTY' },
]

export interface DelegatePermissionPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 선택된 구성원의 userClientNo 전달 */
  onConfirm: (userClientNo: number) => void | Promise<void>
  /** getRepresentativeDelegationCandidateList 조회 결과 */
  candidates: RepresentativeDelegationCandidate[]
  candidatesLoading?: boolean
  /** 위임 API 등 비동기 처리 중 확인 버튼 비활성화 */
  confirmPending?: boolean
}

export const DelegatePermissionPopup = ({
  open,
  onOpenChange,
  onConfirm,
  candidates,
  candidatesLoading = false,
  confirmPending = false,
}: DelegatePermissionPopupProps) => {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    if (open) setSelectedId(null)
  }, [open])

  const handleSelectionChange = (e: DataGridSelectionChangeEvent<RepresentativeDelegationCandidate>) => {
    const picked = e.selectedRows[0]
    setSelectedId(picked ? String(picked.userClientNo) : null)
  }

  const confirmDisabled = selectedId === null || confirmPending

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="대표 관리자 권한 위임"
      size="md"
      cancelText="취소"
      confirmText="변경"
      confirmDisabled={confirmDisabled}
      onConfirm={() => {
        if (selectedId !== null) void onConfirm(Number(selectedId))
      }}
    >
      <div className="flex w-full flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-body-1">구성원 선택</span>
          <span className="text-body-4 text-gray-3">
            총 <span className="text-body-3 text-primary">{candidates.length}</span>명
          </span>
        </div>
        <DataGrid
          data={candidates}
          columns={DELEGATE_CANDIDATE_COLUMNS}
          dataItemKey="userClientNo"
          selectedKey={selectedId}
          onSelectionChange={handleSelectionChange}
          pageable={false}
          sortable={false}
          bordered
          isLoading={candidatesLoading}
          className="max-h-[360px] overflow-y-auto"
        >
          <DataGridEmpty type="member" />
        </DataGrid>
      </div>
    </Popup>
  )
}

DelegatePermissionPopup.displayName = 'DelegatePermissionPopup'
