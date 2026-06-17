import { useCallback, useEffect, useMemo, useState } from 'react'

import { useOrgnzMembers } from '@/entities/company/orgnz/useOrgnzMembers'
import { type DataGridPageChangeEvent } from '@/shared/components/data-grid'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

type UseOrgnzMemberPanelArgs = {
  selectedOrgnzNo: number | null
  /** 선택 조직 변경 감지용 키 (조직 전환 시 페이지·선택 초기화) */
  selectedOrgnzId: string | undefined
}

/**
 * 선택된 조직의 구성원 목록 — 페이지네이션 + 행 선택 상태.
 *
 * 조직 전환 시 page/선택 초기화, 페이지·페이지크기 변경 핸들러를 캡슐화한다.
 * 모달 오케스트레이션(조직 이동·보기)은 소비처(OrgnzManageList)가 담당한다.
 */
export const useOrgnzMemberPanel = ({
  selectedOrgnzNo,
  selectedOrgnzId,
}: UseOrgnzMemberPanelArgs) => {
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([])

  const { data: membersData, isFetching: membersFetching } = useOrgnzMembers(selectedOrgnzNo, {
    pageNum,
    pageSize,
  })

  const totalCount = membersData?.totalCount ?? 0
  const members = useMemo(() => membersData?.list ?? [], [membersData?.list])
  const selectedIdsSet = useMemo(() => new Set(selectedMemberIds), [selectedMemberIds])
  const tableSkip = (pageNum - 1) * pageSize

  useEffect(() => {
    setSelectedMemberIds([])
    setPageNum(1)
  }, [selectedOrgnzId])

  const handleGridPageChange = useCallback(({ skip, take }: DataGridPageChangeEvent) => {
    setPageNum(Math.floor(skip / take) + 1)
    setSelectedMemberIds([])
  }, [])

  const handlePageSizeChange = useCallback((value: string) => {
    setPageSize(Number(value))
    setPageNum(1)
    setSelectedMemberIds([])
  }, [])

  return {
    pageSize,
    tableSkip,
    totalCount,
    members,
    selectedMemberIds,
    setSelectedMemberIds,
    selectedIdsSet,
    membersFetching,
    handleGridPageChange,
    handlePageSizeChange,
  }
}
