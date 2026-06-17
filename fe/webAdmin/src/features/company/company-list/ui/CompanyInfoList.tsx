import type { Client, ClientListSearchItem, ClientListSearchKey } from '@repo/api/client-manage'
import { useCodeList } from '@repo/common-code'
import { useNavigate } from '@tanstack/react-router'
import { type KeyboardEvent, memo, useCallback, useMemo, useState } from 'react'

import { useGetClientManageList } from '@/entities/client/useGetClientManageList'
import { SelectBox } from '@/shared/components/combobox'
import { DataGrid, type DataGridRowClickEvent } from '@/shared/components/data-grid'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { useListPagination } from '@/shared/hooks/useListPagination'
import { Input } from '@/shared/ui/input'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'

import { getCompanyInfoColumns } from './CompanyInfoListColumns'

const COMPANY_KEYWORD_OPTIONS: { value: ClientListSearchKey; label: string }[] = [
  { value: 'CLIENT_CODE', label: '회사 코드' },
  { value: 'CLIENT_NAME', label: '회사명' },
]
type CompanyInfoListProps = {
  onRowClick?: (clientNo: number, clientName?: string) => void
}

const CompanyInfoList = ({ onRowClick }: CompanyInfoListProps) => {
  const navigate = useNavigate()
  const { pageNum, pageSize, skip, handlePageChange, handlePageSizeChange, resetPage } =
    useListPagination()

  const [keywordSelect, setKeywordSelect] = useState<ClientListSearchKey>(
    COMPANY_KEYWORD_OPTIONS[0].value
  )
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [appliedKeywordSelect, setAppliedKeywordSelect] = useState<ClientListSearchKey>(
    COMPANY_KEYWORD_OPTIONS[0].value
  )

  const searchList = useMemo<ClientListSearchItem[] | undefined>(() => {
    const trimmed = appliedKeyword.trim()
    if (!trimmed) return undefined
    return [{ searchKey: appliedKeywordSelect, searchValue: trimmed, searchType: 'L' }]
  }, [appliedKeyword, appliedKeywordSelect])

  const { data, isLoading, isFetching } = useGetClientManageList({ pageNum, pageSize, searchList })
  const clientList = data?.list ?? []
  const totalCount = data?.totalCount ?? 0

  // getCompanyInfoColumns 은 CommonCodeData 전체(map 포함)가 필요하므로 list 대신 data 전달
  const { data: serviceStatusData } = useCodeList('SERVICE_STATUS')
  const columns = useMemo(() => getCompanyInfoColumns(serviceStatusData), [serviceStatusData])

  const handleRowClick = useCallback((e: DataGridRowClickEvent<Client>) => {
    if (onRowClick) {
      onRowClick(e.dataItem.clientNo, e.dataItem.clientName)
      return
    }
    navigate({ to: '/company/detail', search: { clientNo: e.dataItem.clientNo } })
  }, [navigate, onRowClick])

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

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[200px]">
        <LoadingSpinner />
      </div>
    )
  }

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
            items={COMPANY_KEYWORD_OPTIONS}
            value={keywordSelect}
            onChange={(v) => setKeywordSelect(v as ClientListSearchKey)}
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
      <DataGrid<Client>
        data={clientList}
        columns={columns}
        pageable
        sortable
        pageSize={pageSize}
        totalCount={totalCount}
        skip={skip}
        onPageChange={handlePageChange}
        onRowClick={handleRowClick}
        rowTestId="company-list-row"
        isLoading={isFetching}
        borderless
      />
    </div>
  )
}

CompanyInfoList.displayName = 'CompanyInfoList'

export const CompanyInfoListMemo = memo(CompanyInfoList)
CompanyInfoListMemo.displayName = 'CompanyInfoListMemo'
