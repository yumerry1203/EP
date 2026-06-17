/**
 * 구성원 목록 상단: 필터·조회 결과·액션 버튼·페이지 크기
 * 단일 책임: 툴바 UI 및 콜백만. 상태는 부모가 보유.
 */
import { Download, Plus } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useCallback } from 'react'

import { SelectBox } from '@/shared/components/combobox'
import { MultiSelectBox } from '@/shared/components/multi-select-combobox'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
export interface MemberListToolbarProps {
  /** 조직 권한 필터 옵션  */
  organizationRoleItems: { value: string; label: string }[]
  /** 조직 권한 필터 선택값 */
  selectedOrgnzRoles: string[]
  onSelectedOrgnzRolesChange: (v: string[]) => void
  /** 가입 상태 필터 옵션 (전체 + MEMBERSHIP_STATUS 공통코드) */
  membershipStatusItems: { value: string; label: string }[]
  /** 가입 상태 필터 선택값 */
  selectedMemberStatuses: string[]
  onSelectedMemberStatusesChange: (v: string[]) => void
  /** 검색 항목 (구성원명 / 이메일 주소 / 구성원 코드 / 휴대전화번호) */
  searchCriterion: string
  onSearchCriterionChange: (v: string) => void
  /** 검색어 입력값 (입력 중) */
  searchKeyword: string
  onSearchKeywordChange: (v: string) => void
  /** 엔터 시 조회 적용 */
  onSearchSubmit?: () => void
  /** 조회 결과 건수 */
  totalCount: number
  /** 구성원 초대 클릭 */
  onInvite: () => void
  /** 대표권한위임 팝업 열기 */
  onDelegatePermission: () => void
  /** 대표권한위임 버튼 노출 여부 (대표관리자·총관리자만) */
  showDelegatePermission?: boolean
  /** 엑셀 다운로드 클릭 */
  onExcelDownload: () => void
  /** 페이지 크기 */
  pageSize: number
  onPageSizeChange: (v: number) => void
}

/** 기획 3-3 검색 항목 (기본값: 구성원명) */
/** API·MemberList searchParams와 동일한 value 사용 (userCode 등 오타 주의) */
const SEARCH_CRITERION_OPTIONS = [
  { value: 'userName', label: '구성원명' },
  { value: 'email', label: '이메일 주소' },
  { value: 'userCode', label: '구성원 코드' },
]

export const MemberListToolbar = ({
  organizationRoleItems,
  selectedOrgnzRoles,
  onSelectedOrgnzRolesChange,
  membershipStatusItems,
  selectedMemberStatuses,
  onSelectedMemberStatusesChange,
  searchCriterion,
  onSearchCriterionChange,
  searchKeyword,
  onSearchKeywordChange,
  onSearchSubmit,
  totalCount,
  onInvite,
  onDelegatePermission,
  showDelegatePermission = false,
  onExcelDownload,
  pageSize,
  onPageSizeChange,
}: MemberListToolbarProps) => {
  const handleKeywordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => onSearchKeywordChange(e.target.value),
    [onSearchKeywordChange]
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onSearchSubmit?.()
      }
    },
    [onSearchSubmit]
  )

  const handlePageSizeChange = useCallback(
    (value: string) => onPageSizeChange(Number(value)),
    [onPageSizeChange]
  )

  return (
    <>
      <div className="flex gap-2">
        <MultiSelectBox
          items={organizationRoleItems}
          value={selectedOrgnzRoles}
          onChange={onSelectedOrgnzRolesChange}
          placeholder="권한"
          width="min-w-[81px]"
        />
        <MultiSelectBox
          items={membershipStatusItems}
          value={selectedMemberStatuses}
          onChange={onSelectedMemberStatusesChange}
          placeholder="가입 상태"
          width="min-w-[108px]"
        />
        <div className="flex gap-2 ml-auto">
          <SelectBox
            items={SEARCH_CRITERION_OPTIONS}
            value={searchCriterion}
            onChange={onSearchCriterionChange}
            placeholder="검색 항목"
            width="w-[140px]"
            size="sm"
          />
          <div className="w-[280px] flex items-center">
            <Input
              type="text"
              size="sm"
              value={searchKeyword}
              onChange={handleKeywordChange}
              onKeyDown={handleKeyDown}
              placeholder="검색어를 입력해 주세요."
              className="w-full focus-visible:ring-0 focus-visible:ring-offset-0"
              endIcon={<img src="/images/icons/icon_search_black.svg" alt="search"/>}
            />
          </div>
        </div>
      </div>
      <div className="flex justify-between items-center mt-4 px-6 py-4 bg-disabled rounded-t-xl border border-input border-b-0">
        <div className="flex items-center text-body-4 text-gray-3">
          <span>조회 결과</span>
          <span className="text-primary text-body-3 ml-2">{totalCount}</span>
          <span>건</span>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onInvite}>
            <Plus className="w-4 h-4 mr-1" />
            구성원 초대
          </Button>
          {showDelegatePermission && (
            <Button variant="common" onClick={onDelegatePermission}>
              대표권한위임
            </Button>
          )}
          <Button variant="muted" onClick={onExcelDownload}>
            <Download className="w-[19px] h-[17px] mr-1" />
            엑셀 다운로드
          </Button>
          <SelectBox
            items={PAGE_SIZE_OPTIONS}
            value={pageSize.toString()}
            onChange={handlePageSizeChange}
            placeholder="선택하세요"
            width="w-[140px]"
            size="sm"
          />
        </div>
      </div>
    </>
  )
}

MemberListToolbar.displayName = 'MemberListToolbar'
