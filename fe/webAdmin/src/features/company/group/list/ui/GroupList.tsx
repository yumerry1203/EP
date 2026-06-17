import type { GetOrgnzListRequest, OrgnzListItem } from '@repo/api/orgnz'
import { useCodeList } from '@repo/common-code'
import { useNavigate } from '@tanstack/react-router'
import { type KeyboardEvent, memo, useCallback, useMemo, useState } from 'react'

import { useGroupList } from '@/entities/company/group/useGroupList'
import { SelectBox } from '@/shared/components/combobox'
import { DataGrid, type DataGridRowClickEvent } from '@/shared/components/data-grid'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { useListPagination } from '@/shared/hooks/useListPagination'
import { Input } from '@/shared/ui/input'

import { getGroupListColumns } from './GroupListColumns'

/**
 * getOrgnzList 검색 항목 옵션.
 * server-docs(`orgnzManageController.html` getOrgnzList) 정본:
 *   searchKey 화이트리스트 = `ORGNZ_NAME`(조직명) / `ORGNZ_CODE`(조직코드)
 *   searchType = `E`(완전) / `L`(부분 LIKE)
 *   SearchListNormalizer.forOrgnz — 100자 truncate, blank drop
 */
type GroupSearchKey = 'ORGNZ_NAME' | 'ORGNZ_CODE'

const GROUP_KEYWORD_OPTIONS: { value: GroupSearchKey; label: string }[] = [
  { value: 'ORGNZ_CODE', label: '조직 코드' },
  { value: 'ORGNZ_NAME', label: '조직명' },
]

const GroupList = () => {
  const navigate = useNavigate()
  const { pageNum, pageSize, skip, handlePageChange, handlePageSizeChange, resetPage } =
    useListPagination()

  const [keywordSelect, setKeywordSelect] = useState<GroupSearchKey>(
    GROUP_KEYWORD_OPTIONS[0].value
  )
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [appliedKeywordSelect, setAppliedKeywordSelect] = useState<GroupSearchKey>(
    GROUP_KEYWORD_OPTIONS[0].value
  )

  const searchList = useMemo<GetOrgnzListRequest['searchList']>(() => {
    const trimmed = appliedKeyword.trim()
    if (!trimmed) return undefined
    return [{ searchKey: appliedKeywordSelect, searchValue: trimmed, searchType: 'L' }]
  }, [appliedKeyword, appliedKeywordSelect])

  const { data, isFetching } = useGroupList({ pageNum, pageSize, searchList })

  const totalCount = data?.totalCount ?? 0
  const list = data?.list ?? []

  const { map: serviceStatus } = useCodeList('SERVICE_STATUS')
  const columns = useMemo(() => getGroupListColumns(serviceStatus), [serviceStatus])

  const handleRowClick = useCallback((e: DataGridRowClickEvent<OrgnzListItem>) => {
    navigate({
      to: '/company/group/detail',
      // clientNo: 초대 시 행사·조직 옵션을 해당 조직 소속 회사로 스코핑(OWNER 크로스테넌트 정합).
      // getOrgnz 상세 응답에는 clientNo가 없으므로 목록 행(OrgnzListDtoV1.clientNo)에서 넘긴다.
      search: { orgnzNo: e.dataItem.orgnzNo, clientNo: e.dataItem.clientNo },
    })
  }, [navigate])

  const applySearch = useCallback(() => {
    setAppliedKeyword(keyword)
    setAppliedKeywordSelect(keywordSelect)
    resetPage()
  }, [keyword, keywordSelect, resetPage])

  const handleKeywordChange = useCallback((value: string) => {
    setKeyword(value)
    if (!value.trim() && appliedKeyword) {
      setAppliedKeyword('')
      resetPage()
    }
  }, [appliedKeyword, resetPage])

  const handleKeywordEnter = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    applySearch()
  }, [applySearch])

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end">
        <div className="flex items-center text-body-4 text-gray-3">
          <span>조회 결과</span>
          <span className="text-primary text-body-3 ml-2">{totalCount}</span>
          <span>건</span>
        </div>
        <div className="flex items-center gap-2">
          <SelectBox
            items={GROUP_KEYWORD_OPTIONS}
            value={keywordSelect}
            onChange={(v) => setKeywordSelect(v as GroupSearchKey)}
            width="w-[140px]"
            size="sm"
          />
          <Input
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            placeholder="검색어를 입력해 주세요."
            size="sm"
            endIcon={
              <button
                type="button"
                onClick={applySearch}
                aria-label="검색"
                className="flex items-center"
              >
                <img src="/images/icons/icon_search_black.svg" alt="" />
              </button>
            }
            className="w-[320px]"
            wrapperClassName="w-[320px]"
            onKeyDown={handleKeywordEnter}
          />
          <SelectBox
            items={PAGE_SIZE_OPTIONS}
            value={pageSize.toString()}
            onChange={handlePageSizeChange}
            width="w-40"
            size="sm"
          />
        </div>
      </div>
      <DataGrid<OrgnzListItem>
        data={list}
        columns={columns}
        pageable
        sortable
        pageSize={pageSize}
        totalCount={totalCount}
        skip={skip}
        isLoading={isFetching}
        onPageChange={handlePageChange}
        onRowClick={handleRowClick}
        borderless
        overflowVisible={true}
      />
    </div>
  )
}

GroupList.displayName = 'GroupList'

export const GroupListMemo = memo(GroupList)
GroupListMemo.displayName = 'GroupListMemo'
