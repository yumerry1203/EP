import type { MemberListSearchFilters } from '../memberListSearch'

export type MemberListGridProps = {
  listSearch: MemberListSearchFilters
  pageNum: number
  onPageNumChange: (pageNum: number) => void
  searchSeq?: number
}
