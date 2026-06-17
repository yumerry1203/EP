import { useCommonCodeStore } from '@repo/common-code'
import { colors, shadow } from '@repo/design-token/tokens'
import {
  type Cell,
  type Column,
  type ColumnDef,
  type ColumnSizingState,
  type ExpandedState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  type Row,
  type RowSelectionState,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { ComponentProps, CSSProperties, Dispatch, ReactNode, SetStateAction } from 'react'
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { formatDate, formatNumber, formatPhone } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Checkbox } from '@/shared/ui/checkbox'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Pagination } from '@/shared/ui/pagination'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio'

import { DataGridEmpty } from './data-grid-empty'
type DataGridCheckboxOnChecked = Parameters<
  NonNullable<ComponentProps<typeof Checkbox>['onCheckedChange']>
>[0]

// ─────────────────────────────── types ───────────────────────────────

/** 셀 렌더용 props */
export interface DataGridCellProps<T = Record<string, unknown>> {
  dataItem: T
  field: string
}

/** 페이지 변경 이벤트 */
export interface DataGridPageChangeEvent {
  skip: number
  take: number
}

/** 정렬 변경 이벤트 */
export interface DataGridSortChangeEvent {
  sort: Array<{ field: string; dir: 'asc' | 'desc' }>
}

/** 선택 변경 이벤트 */
export interface DataGridSelectionChangeEvent<T = Record<string, unknown>> {
  selectedRows: T[]
  dataItems?: T[]
}

/** 헤더 전체 선택 이벤트 */
export interface DataGridHeaderSelectionChangeEvent {
  checked: boolean
}

/** 행 클릭 이벤트 */
export interface DataGridRowClickEvent<T = Record<string, unknown>> {
  dataItem: T
}

export interface DataGridColumn<T extends object = Record<string, unknown>> {
  field: string
  title?: string
  width?: number
  cell?: (props: DataGridCellProps<T>) => ReactNode
  cells?: {
    data?: (props: DataGridCellProps<T>) => ReactNode
  }
  headerCell?: () => ReactNode
  sortable?: boolean
  filterable?: boolean
  /** true | 'left': 좌측 고정, 'right': 우측 고정 */
  locked?: boolean | 'left' | 'right'
  ellipsis?: boolean
  /** tbody 셀(`td`)에만 적용 (헤더 제외) */
  className?: string
  /**
   * 셀 표시 형식. 하나만 사용.
   * - 'number' → 숫자(천단위 구분)
   * - 'date' → 날짜(yyyy.MM.dd). 빈 값·null → "-"
   * - 'percent' → 퍼센트
   * - 'string_removeZero' → 앞 0 제거
   * - 'tel' → 전화번호 하이픈 포맷 (formatPhone.format). 빈 값 → "-"
   * - 그 외(예: 'OFFICE_POSITION', 'OFFICE_DUTY') → 공통코드 타입 치환 (useCommonCodeStore 직접 구독)
   */
  readFormat?: string
}

export interface DataGridProps<T extends object = Record<string, unknown>> {
  data: T[]
  /**
   * 컬럼 정의 배열. **반드시 `useMemo`로 참조를 안정화해야 한다.**
   * 부모 렌더마다 새 배열(`columns={[...]}`)을 내려주면 `dataColumns` useMemo가
   * 매 렌더마다 무효화되어 TanStack Table 내부 상태(정렬·resize 등)가 초기화된다.
   */
  columns: DataGridColumn<T>[]
  pageable?: boolean
  pageSize?: number
  sortable?: boolean
  filterable?: boolean
  selectable?: boolean | { enabled: boolean; mode?: 'single' | 'multiple' }
  /** 서버에서 내려주는 전체 건수(페이지네이션). 생략 시 `data` 길이로 클라이언트 전용 슬라이스. */
  totalCount?: number
  skip?: number
  sort?: Array<{ field: string; dir: 'asc' | 'desc' }>
  onPageChange?: (event: DataGridPageChangeEvent) => void
  onSortChange?: (event: DataGridSortChangeEvent) => void
  onSelectionChange?: (event: DataGridSelectionChangeEvent<T>) => void
  onHeaderSelectionChange?: (event: DataGridHeaderSelectionChangeEvent) => void
  selectedField?: string
  /**
   * selectable 일 때: 행에 `selected`(또는 커스텀 selectedField)를 두지 않고,
   * `dataItemKey` 값과 동일한 문자열 집합으로 선택을 동기화.
   * 없으면 `totalCount` 가 있을 때만 `selectedField` 를 행에서 읽음(레거시).
   */
  selectedKeys?: ReadonlySet<string>
  /** 체크박스 비활성화할 행 키 집합 (`dataItemKey` 기준). `selectable` prop과 함께 사용. */
  disabledKeys?: ReadonlySet<string>
  /**
   * 단일 행 선택용 편의 prop. `selectedKeys`와 동시에 넘기지 않는 것을 권장하며,
   * 둘 다 있으면 `selectedKeys`가 우선한다. `null`/`''`는 선택 없음.
   * prop을 넘기면(`undefined`가 아니면) 키 기반 동기화 + **`selectable`을 안 넘겨도 `mode: 'single'` 선택 열이 켜짐**
   * (`selectable: false` / `{ enabled: false }`는 예외로 끔).
   */
  selectedKey?: string | null
  dataItemKey?: string
  style?: CSSProperties
  isLoading?: boolean
  className?: string
  children?: ReactNode
  accordion?: boolean
  /** 아코디언 토글 열 너비(px). 기본 40 */
  accordionColumnWidth?: number
  /** 아코디언 화살표 아이콘 크기(px). 기본 20 */
  accordionIconSize?: number
  renderExpandedContent?: (row: T) => ReactNode
  onRowClick?: (event: DataGridRowClickEvent<T>) => void
  /** E2E·접근성용 data row `<tr>` test id (hover underline·empty row 제외) */
  rowTestId?: string
  /** 모든 셀에 좌우 테두리 추가. 기본: 행 구분선(수평)만 표시 */
  bordered?: boolean
  /** 외곽 테두리 제거 — 다른 카드/컨테이너 내에서 이중 테두리 방지 */
  borderless?: boolean
  /** empty 에 border-b 생략 */
  emptyNoBorder?: boolean
  /** true면 루트 overflow-visible + 테이블 영역을 콘텐츠 높이로 확장(세로 스크롤 없음). 고정 높이+내부 스크롤은 기본(false) */
  overflowVisible?: boolean
  /** 컬럼 너비 드래그 리사이징 활성화 */
  resizable?: boolean
  /** bordered와 함께 사용. true면 내부 컨테이너 상단 모서리에도 rounded-t-xl 적용 (팝업 내 독립 그리드용) */
  roundedTop?: boolean
  /** 가상 스크롤 활성화 — 대규모 목록 성능 개선. hover-underline·accordion 확장 비활성화됨 */
  virtualized?: boolean
}

// ─────────────────────────── pinning style ────────────────────────────

/**
 * TanStack Table sticky 피닝 스타일
 * 마지막 좌측 고정 컬럼 / 첫 번째 우측 고정 컬럼에만 inset shadow 적용.
 * border-collapse: separate + border-spacing: 0 환경에서 정상 동작.
 */
const getCommonPinningStyles = (
  column: Column<Record<string, unknown>>,
  opts?: { suppressLastLeftShadow?: boolean },
): CSSProperties => {
  const isPinned = column.getIsPinned()
  if (!isPinned) return {}
  const isLastLeft = isPinned === 'left' && column.getIsLastColumn('left')
  const isFirstRight = isPinned === 'right' && column.getIsFirstColumn('right')
  const showLastLeftShadow = isLastLeft && !opts?.suppressLastLeftShadow
  return {
    left: isPinned === 'left' ? `${column.getStart('left')}px` : undefined,
    right: isPinned === 'right' ? `${column.getAfter('right')}px` : undefined,
    boxShadow: showLastLeftShadow
      ? shadow.pinLeft.web
      : isFirstRight
        ? shadow.pinRight.web
        : undefined,
  }
}

// ─────────────────────────── GridCell ────────────────────────────────

/** 보디 셀 `<td>` 래퍼. 컬럼 ID 캐시와 결합해 렌더 마다 스타일 계산을 재사용한다. */
const GridCell = memo<{ style?: CSSProperties; className: string; children: ReactNode }>(
  ({ style, className, children }) => (
    <td style={style} className={className}>
      {children}
    </td>
  ),
)
GridCell.displayName = 'GridCell'

/**
 * 보디 셀(`<td>`) 렌더 — 비가상(DataRow)·가상(VirtualRow) 행 공통 헬퍼.
 * `isExpanded`(아코디언 확장 강조)는 비가상 행에서만 true; 가상 행은 항상 false 를 넘겨
 * 기존 가상 행 출력과 동일하게 유지한다.
 */
const renderGridCell = (
  cell: Cell<Record<string, unknown>, unknown>,
  visibleIdx: number,
  visibleArr: Cell<Record<string, unknown>, unknown>[],
  opts: {
    pinnedStylesCache: Map<string, CSSProperties>
    bordered: boolean
    isExpanded: boolean
  },
): ReactNode => {
  const { column } = cell
  const isPinned = column.getIsPinned()
  const colMeta = column.columnDef.meta as {
    isCheckbox?: boolean
    isSelection?: boolean
    isExpand?: boolean
  }
  const isCompactControlCol = Boolean(colMeta?.isCheckbox || colMeta?.isSelection)
  const isExpandCol = Boolean(colMeta?.isExpand)
  const colConfig = (cell.column.columnDef.meta as { columnConfig?: DataGridColumn })?.columnConfig
  const isFirstVisibleCell = visibleIdx === 0
  const isLastVisibleCell = visibleIdx === visibleArr.length - 1
  return (
    <GridCell
      key={`${cell.id}_${visibleIdx}`}
      style={opts.pinnedStylesCache.get(column.id)}
      className={cn(
        'text-body-5 px-[13px] py-4 border-b border-input text-center bg-background ',
        isPinned && 'sticky z-[1]',
        colConfig?.ellipsis && 'overflow-hidden overflow-clip text-ellipsis whitespace-nowrap max-w-0',
        isCompactControlCol && 'w-[50px] min-w-[50px] max-w-[50px] p-0 align-middle leading-[0]',
        isExpandCol && 'p-0 align-middle leading-[0]',
        opts.bordered && cell.column.getIndex() !== 0 && 'border-l border-input',
        opts.isExpanded && 'bg-primary-10 border-t-2 border-b-0 border-primary-70',
        opts.isExpanded && isFirstVisibleCell && 'border-l-2 rounded-tl-md',
        opts.isExpanded && isLastVisibleCell && 'border-r-2 rounded-tr-md',
        colConfig?.className,
      )}
    >
      {flexRender(cell.column.columnDef.cell, cell.getContext())}
    </GridCell>
  )
}

// ─────────────────────────── sort icons ──────────────────────────────

const SortAscIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 3l4 4H1l4-4z" fill="currentColor" />
  </svg>
)

const SortDescIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 7L1 3h8L5 7z" fill="currentColor" />
  </svg>
)

// ───────────────────── row hover underline (gradient) ─────────────────

/** 행 호버 언더라인(아래로 살짝 나가는 그라데이션) 높이 — tbody 마지막 행에는 언더라인 tr을 두지 않아 그리드 밑으로 넘치지 않게 함 */
const HOVER_UNDERLINE_PX = 16

/**
 * 직전 형제 `<tr class="peer">`(데이터 행)의 hover 상태를 `peer-hover` 로 받아 그라데이션을 켠다.
 * React state 없이 CSS 만으로 동작하므로 hover 마다 DataGrid 전체가 재렌더되지 않는다.
 */
const DataGridHoverUnderlineRow = ({ colSpan }: { colSpan: number }) => (
  <tr
    aria-hidden
    className="opacity-0 transition-opacity duration-150 [tr.peer:hover_+_&]:opacity-80 [&_td]:!p-0 [&_td]:!border-0"
  >
    <td
      colSpan={colSpan}
      className="relative border-0 bg-transparent p-0 h-0 overflow-visible"
    >
      <div
        className="absolute left-0 right-0 z-[2] pointer-events-none"
        style={{
          height: HOVER_UNDERLINE_PX,
          bottom: -HOVER_UNDERLINE_PX,
          background: `linear-gradient(180deg, ${colors.dataGridRowHoverUnderline} 0%, ${colors.dataGridRowHoverUnderline}00 67.86%)`,
        }}
      />
    </td>
  </tr>
)
DataGridHoverUnderlineRow.displayName = 'DataGridHoverUnderlineRow'

/** colSpan이 바뀔 때만 리렌더 (일반적으로 컬럼 추가·제거 시에만 변경) */
const MemoHoverUnderlineRow = memo(
  DataGridHoverUnderlineRow,
  (prev, next) => prev.colSpan === next.colSpan,
)
MemoHoverUnderlineRow.displayName = 'MemoHoverUnderlineRow'

// ─────────────────────── MemoDataRow (non-virtualized) ─────────────────────

type DataRowBaseProps = {
  rowId: string
  rowOriginal: Record<string, unknown>
  isSelected: boolean
  /** 체크박스 비활성 여부 — `disabledKeys` 변경 시 행을 재렌더(셀이 ref로 최신값 읽음)시키기 위한 비교 신호 */
  isDisabled: boolean
  isExpanded: boolean
  pinnedStylesCache: Map<string, CSSProperties>
  visibleColumnSignature: string
  bordered: boolean
  accordion: boolean | undefined
  onRowClick: ((args: { dataItem: Record<string, unknown> }) => void) | undefined
  rowTestId: string | undefined
  isLastBodyRow: boolean
  colSpan: number
  // 비교 대상 아님 — 렌더 데이터
  // (row object 참조는 rowOriginal 로 대리 비교)
  row: Row<Record<string, unknown>>
  renderExpandedContent: ((item: Record<string, unknown>) => ReactNode) | undefined
}

const areDataRowPropsEqual = (prev: DataRowBaseProps, next: DataRowBaseProps) =>
  prev.rowId === next.rowId &&
  prev.rowOriginal === next.rowOriginal &&
  prev.isSelected === next.isSelected &&
  prev.isDisabled === next.isDisabled &&
  prev.isExpanded === next.isExpanded &&
  prev.pinnedStylesCache === next.pinnedStylesCache &&
  prev.visibleColumnSignature === next.visibleColumnSignature &&
  prev.bordered === next.bordered &&
  prev.accordion === next.accordion &&
  prev.onRowClick === next.onRowClick &&
  prev.rowTestId === next.rowTestId &&
  prev.isLastBodyRow === next.isLastBodyRow &&
  prev.colSpan === next.colSpan
// renderExpandedContent 는 소비처(TransportManage 등)에서 useCallback 으로 안정화되어 참조가 변하지 않으므로 비교 생략

const DataRowImpl = ({
  row,
  isSelected,
  isExpanded,
  pinnedStylesCache,
  bordered,
  accordion,
  onRowClick,
  rowTestId,
  isLastBodyRow,
  colSpan,
  renderExpandedContent,
}: DataRowBaseProps) => {
  return (
    <Fragment>
      <tr
        data-testid={rowTestId}
        data-selected={isSelected ? 'true' : undefined}
        tabIndex={onRowClick ? 0 : undefined}
        onClick={(e) => {
          if (accordion) {
            if ((e.target as HTMLElement).closest('button,input')) return
            row.toggleExpanded()
          }
          onRowClick?.({ dataItem: row.original })
        }}
        onKeyDown={onRowClick ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onRowClick({ dataItem: row.original })
          }
        } : undefined}
        className={cn(
          'peer group [content-visibility:auto] [contain-intrinsic-size:53px]',
          onRowClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset' : 'cursor-default',
          accordion && isExpanded && 'bg-primary-10',
        )}
      >
        {row.getVisibleCells().map((cell, visibleIdx, visibleArr) =>
          renderGridCell(cell, visibleIdx, visibleArr, { pinnedStylesCache, bordered, isExpanded }),
        )}
      </tr>
      {!isLastBodyRow && <MemoHoverUnderlineRow colSpan={colSpan} />}
      {accordion && (
        <tr className={cn(isExpanded ? 'border border-primary' : 'border-0')}>
          <td
            colSpan={row.getVisibleCells().length}
            className={cn(
              'rounded-b-lg border-t-0',
              isExpanded ? 'border-2 border-primary-70 border-t-0' : 'border-0 p-0',
            )}
          >
            <div
              className={cn(
                'grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out',
                isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
              )}
            >
              <div
                className={cn(
                  'overflow-hidden transition-all duration-300 ease-out',
                  isExpanded
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 -translate-y-1 pointer-events-none',
                )}
              >
                <div className={cn('p-4', !isExpanded && 'p-0')}>
                  {renderExpandedContent?.(row.original)}
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}

const MemoDataRow = memo<DataRowBaseProps>(DataRowImpl, areDataRowPropsEqual)
MemoDataRow.displayName = 'MemoDataRow'

// ─────────────────────── MemoVirtualRow (virtualized) ──────────────────────

type VirtualRowBaseProps = {
  rowId: string
  rowOriginal: Record<string, unknown>
  isSelected: boolean
  /** 체크박스 비활성 여부 — `disabledKeys` 변경 시 행 재렌더 신호 (가상 행) */
  isDisabled: boolean
  pinnedStylesCache: Map<string, CSSProperties>
  visibleColumnSignature: string
  bordered: boolean
  accordion: boolean | undefined
  onRowClick: ((args: { dataItem: Record<string, unknown> }) => void) | undefined
  rowTestId: string | undefined
  row: Row<Record<string, unknown>>
}

const areVirtualRowPropsEqual = (prev: VirtualRowBaseProps, next: VirtualRowBaseProps) =>
  prev.rowId === next.rowId &&
  prev.rowOriginal === next.rowOriginal &&
  prev.isSelected === next.isSelected &&
  prev.isDisabled === next.isDisabled &&
  prev.pinnedStylesCache === next.pinnedStylesCache &&
  prev.visibleColumnSignature === next.visibleColumnSignature &&
  prev.bordered === next.bordered &&
  prev.accordion === next.accordion &&
  prev.onRowClick === next.onRowClick &&
  prev.rowTestId === next.rowTestId

const VirtualRowImpl = ({
  row,
  isSelected,
  pinnedStylesCache,
  bordered,
  accordion,
  onRowClick,
  rowTestId,
}: VirtualRowBaseProps) => {
  return (
    <tr
      data-testid={rowTestId}
      data-selected={isSelected ? 'true' : undefined}
      tabIndex={onRowClick ? 0 : undefined}
      onClick={(e) => {
        if (accordion) {
          if ((e.target as HTMLElement).closest('button,input')) return
          row.toggleExpanded()
        }
        onRowClick?.({ dataItem: row.original })
      }}
      onKeyDown={onRowClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onRowClick({ dataItem: row.original })
        }
      } : undefined}
      // virtualized: content-visibility:auto 미적용 — 가상화가 DOM 행 수를 overscan으로 제어하므로 불필요
      className={cn(
        'group',
        onRowClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset' : 'cursor-default',
        accordion && 'cursor-default',
      )}
    >
      {row.getVisibleCells().map((cell, visibleIdx, visibleArr) =>
        renderGridCell(cell, visibleIdx, visibleArr, {
          pinnedStylesCache,
          bordered,
          isExpanded: false,
        }),
      )}
    </tr>
  )
}

const MemoVirtualRow = memo<VirtualRowBaseProps>(VirtualRowImpl, areVirtualRowPropsEqual)
MemoVirtualRow.displayName = 'MemoVirtualRow'

/** 부모가 `data[].selected`(selectedField)만 갱신한 경우 내부 rowSelection 과 맞춤 */
const rowSelectionFromSelectedField = (
  rows: Record<string, unknown>[],
  selectedField: string,
  dataItemKey: string,
): RowSelectionState => {
  const next: RowSelectionState = {}
  for (const row of rows) {
    const id = String(row[dataItemKey] ?? '')
    if (id && Boolean(row[selectedField])) {
      next[id] = true
    }
  }
  return next
}

const rowSelectionFromSelectedKeys = (
  rows: Record<string, unknown>[],
  dataItemKey: string,
  keys: ReadonlySet<string>,
): RowSelectionState => {
  const next: RowSelectionState = {}
  for (const row of rows) {
    const businessId = String(row[dataItemKey] ?? '')
    if (businessId && keys.has(businessId)) {
      next[businessId] = true
    }
  }
  return next
}

const isSameRowSelection = (a: RowSelectionState, b: RowSelectionState): boolean => {
  const keysA = Object.keys(a)
    .filter((k) => a[k])
    .sort()
  const keysB = Object.keys(b)
    .filter((k) => b[k])
    .sort()
  if (keysA.length !== keysB.length) return false
  return keysA.every((k, i) => k === keysB[i])
}

/** `selectedKey` 단일 선택 prop → `selectedKeys`와 동일한 참조 안정 규칙 */
const EMPTY_DATA_GRID_SELECTED_KEYS = new Set<string>()

// ─────────────────────── column builders ─────────────────────────────

type CommonCodeEntry = {
  codeName?: string | null
}
type CommonCodeMap = Map<string, Map<string, CommonCodeEntry>>

interface SelectionColumnOptions {
  selectedField: string
  dataItemKey: string
  isSingleSelect: boolean
  gridDataRef: React.RefObject<Record<string, unknown>[]>
  rowSelectionRef: React.RefObject<RowSelectionState>
  selectedKeysRef: React.RefObject<ReadonlySet<string> | undefined>
  disabledKeysRef: React.RefObject<ReadonlySet<string> | undefined>
  onHeaderSelectionChangeRef: React.RefObject<
    ((e: DataGridHeaderSelectionChangeEvent) => void) | undefined
  >
  setRowSelection: Dispatch<SetStateAction<RowSelectionState>>
}

const buildSelectionColumn = ({
  selectedField,
  dataItemKey,
  isSingleSelect,
  gridDataRef,
  rowSelectionRef,
  selectedKeysRef,
  disabledKeysRef,
  onHeaderSelectionChangeRef,
  setRowSelection,
}: SelectionColumnOptions): ColumnDef<Record<string, unknown>, unknown> => ({
  id: selectedField,
  size: 50,
  minSize: 50,
  maxSize: 50,
  enableSorting: false,
  enablePinning: true,
  meta: { isSelection: true, selectionMode: isSingleSelect ? 'single' : 'multiple' },
  header: () => {
    if (isSingleSelect) return null
    const currentData = gridDataRef.current
    const currentSel = rowSelectionRef.current
    const disabledKeys = disabledKeysRef.current
    const selectableData = disabledKeys?.size
      ? currentData.filter((r) => !disabledKeys.has(String(r[dataItemKey] ?? '')))
      : currentData
    const allSelected =
      selectableData.length > 0 &&
      selectableData.every((r) => currentSel[String(r[dataItemKey] ?? '')])
    return (
      <div className="flex items-center justify-center size-5 mx-auto">
        <Checkbox
          checked={allSelected}
          onCheckedChange={(checked: DataGridCheckboxOnChecked) => {
            const value = checked === true
            onHeaderSelectionChangeRef.current?.({ checked: value })
            const next: RowSelectionState = {}
            gridDataRef.current.forEach((row) => {
              const id = String(row[dataItemKey] ?? '')
              if (id && !disabledKeysRef.current?.has(id)) next[id] = value
            })
            setRowSelection(next)
          }}
        />
      </div>
    )
  },
  cell: ({ row }) => {
    const businessKey = row.id
    const isDisabled = disabledKeysRef.current?.has(businessKey) ?? false
    const checkedFromKeys =
      selectedKeysRef.current != null
        ? selectedKeysRef.current.has(businessKey)
        : row.original[selectedField]
    return (
      <div className="flex items-center justify-center size-5 mx-auto">
        {isSingleSelect ? (
          <RadioGroupItem
            value={row.id}
            id={`data-grid-single-select-${row.id}`}
            aria-label="선택"
          />
        ) : (
          <Checkbox
            checked={Boolean(rowSelectionRef.current[row.id] ?? checkedFromKeys)}
            disabled={isDisabled}
            onCheckedChange={(value: DataGridCheckboxOnChecked) => {
              if (isDisabled) return
              setRowSelection((prev) => {
                const next = { ...prev, [row.id]: value === true }
                return isSameRowSelection(prev, next) ? prev : next
              })
            }}
          />
        )}
      </div>
    )
  },
})

const buildExpandColumn = (
  columnWidth: number,
  iconSize: number,
): ColumnDef<Record<string, unknown>, unknown> => ({
  id: '__expand',
  size: columnWidth,
  minSize: columnWidth,
  maxSize: columnWidth,
  enableSorting: false,
  enablePinning: false,
  meta: { isExpand: true },
  header: () => null,
  cell: ({ row }) => (
    <div className="flex items-center justify-center">
      {row.getIsExpanded() ? (
        <img
          src="/images/icons/icon_chevron.svg"
          alt=""
          width={iconSize}
          height={iconSize}
          className="shrink-0"
          style={{ width: iconSize, height: iconSize }}
        />
      ) : (
        <img
          src="/images/icons/icon_chevron_right.svg"
          alt=""
          width={iconSize}
          height={iconSize}
          className="shrink-0"
          style={{ width: iconSize, height: iconSize }}
        />
      )}
    </div>
  ),
})

interface DataColumnsOptions<T extends object> {
  columns: DataGridColumn<T>[]
  sortable: boolean
  commonCodeMap: CommonCodeMap
}


const buildDataColumns = <T extends object>({
  columns,
  sortable,
  commonCodeMap,
}: DataColumnsOptions<T>): ColumnDef<Record<string, unknown>, unknown>[] => {
  const pinOrder = (c: DataGridColumn<T>) =>
    c.locked === true || c.locked === 'left' ? 0 : c.locked === 'right' ? 2 : 1
  const orderedColumns = [...columns].sort((a, b) => pinOrder(a) - pinOrder(b))

  return orderedColumns.map((col) => {
    const cellRenderer = col.cells?.data ?? col.cell
    return {
      id: col.field,
      accessorKey: col.field,
      size: typeof col.width === 'number' ? col.width : 120,
      enableSorting: col.sortable ?? sortable,
      enablePinning: true,
      meta: { columnConfig: col },
      header: () =>
        col.headerCell ? (
          col.headerCell()
        ) : (
          <span className="flex items-center justify-center">{col.title ?? col.field}</span>
        ),
      cell: ({ row }: { row: { original: Record<string, unknown> } }) => {
        const props: DataGridCellProps<T> = {
          dataItem: row.original as T,
          field: col.field,
        }
        if (cellRenderer) return <>{cellRenderer(props)}</>

        const value = row.original[col.field]
        let display: string
        if (!col.readFormat) {
          // plain 값 — ellipsis 여부와 무관하게 빈 값·null 은 '-' (그리드 SSOT)
          display =
            value != null && value !== '' ? String(value) : '-'
        } else {
          const rf = col.readFormat
          if (rf === 'date') {
            display = formatDate.dottedDate(value as string | Date | null | undefined)
          } else if (rf === 'number') {
            display = formatNumber.withComma(value as number | string | null | undefined)
          } else if (rf === 'percent') {
            if (value == null || value === '') {
              display = ''
            } else {
              const num = typeof value === 'number' ? value : parseFloat(String(value))
              display = Number.isNaN(num) ? String(value) : formatNumber.percent(num)
            }
          } else if (rf === 'string_removeZero') {
            if (value == null) {
              display = ''
            } else {
              const s = String(value).replace(/^0+/, '')
              display = s === '' ? '0' : s
            }
          } else if (rf === 'tel') {
            display = formatPhone.format(value as string | null | undefined) || '-'
          } else {
            const raw = value == null || value === '' ? '' : String(value)
            if (!raw) {
              display = '-'
            } else {
              const groupKey = String(rf).toUpperCase()
              const hit = commonCodeMap.get(groupKey)?.get(raw.toUpperCase())
              display = hit?.codeName ?? ''
            }
          }
        }

        // ellipsis(잘리는) 텍스트 셀만 행마다 네이티브 title 툴팁 부여 — 말줄임으로 가려진 전체 값을 호버로 노출.
        // 비-ellipsis 셀은 전체가 보이므로 title 생략. 빈 값('-'·'')도 생략.
        const title = col.ellipsis && display && display !== '-' ? display : undefined
        return (
          <span
            className={
              col.ellipsis ? 'block overflow-hidden overflow-clip text-ellipsis whitespace-nowrap' : undefined
            }
            title={title}
          >
            {display}
          </span>
        )
      },
    }
  })
}

// ─────────────────────────── component ───────────────────────────────

const DataGridInner = <T extends object = Record<string, unknown>>({
  data,
  columns,
  pageable = true,
  pageSize = 10,
  sortable = true,
  selectable,
  totalCount: serverTotalCount,
  skip: externalSkip,
  sort: externalSort,
  onPageChange,
  onSortChange,
  onSelectionChange,
  onHeaderSelectionChange,
  selectedField = 'selected',
  selectedKeys,
  selectedKey,
  dataItemKey = 'id',
  style,
  isLoading = false,
  className,
  children,
  accordion = false,
  accordionColumnWidth = 40,
  accordionIconSize = 20,
  renderExpandedContent,
  onRowClick,
  rowTestId,
  bordered = false,
  borderless = false,
  emptyNoBorder = false,
  overflowVisible = false,
  resizable = false,
  roundedTop = false,
  virtualized = false,
  disabledKeys,
}: DataGridProps<T>) => {
  const [internalSkip, setInternalSkip] = useState(0)
  const skip = externalSkip ?? internalSkip
  const [expanded, setExpanded] = useState<ExpandedState>({})

  const allData = useMemo(() => data ?? [], [data])

  const resolvedSelectedKeys = useMemo((): ReadonlySet<string> | undefined => {
    if (selectedKeys != null) return selectedKeys
    if (selectedKey !== undefined) {
      return selectedKey ? new Set([selectedKey]) : EMPTY_DATA_GRID_SELECTED_KEYS
    }
    return undefined
  }, [selectedKeys, selectedKey])

  const serverTotal = serverTotalCount

  const totalCount = useMemo(() => serverTotal ?? allData.length, [serverTotal, allData.length])
  const totalPages = useMemo(() => Math.ceil(totalCount / pageSize), [totalCount, pageSize])
  // Pagination 컴포넌트는 1-기반 페이지 번호를 사용한다 (skip=0 → page=1)
  const currentPage = useMemo(() => Math.floor(skip / pageSize) + 1, [skip, pageSize])
  const isEmpty = totalCount === 0
  const gridData = useMemo(
    () => (serverTotal === undefined && pageable ? allData.slice(skip, skip + pageSize) : allData),
    [serverTotal, allData, skip, pageSize, pageable]
  )

  /**
   * TanStack Table getRowId: dataItemKey 값을 row id로 사용.
   * index는 dataItemKey가 비어있는 경우(서버 응답 이상)에만 폴백으로 사용.
   * pagination/sorting 변경에도 id가 안정적으로 유지됨.
   */
  const getRowId = useCallback(
    (row: Record<string, unknown>, index: number): string => {
      const key = String(row[dataItemKey] ?? '')
      return key !== '' ? key : String(index)
    },
    [dataItemKey],
  )

  const selectableConfig = useMemo(() => {
    const singleFromKey =
      selectedKey !== undefined
        ? ({ enabled: true as const, mode: 'single' as const })
        : undefined

    // 명시적 boolean false → 선택 컬럼 off
    if (selectable === false) return undefined

    // 명시적 boolean true → multiple, 단 selectedKey 가 있으면 single
    if (selectable === true) {
      return selectedKey !== undefined
        ? singleFromKey
        : { enabled: true as const, mode: 'multiple' as const }
    }

    // 미전달(undefined) → selectedKey 있으면 single, 없으면 off
    if (selectable == null) {
      return singleFromKey
    }

    // object 형식
    if (!selectable.enabled) return undefined
    if (selectedKey !== undefined) return singleFromKey
    return {
      enabled: true as const,
      mode: (selectable.mode ?? 'multiple') as 'single' | 'multiple',
    }
  }, [selectable, selectedKey])

  const [sorting, setSorting] = useState<SortingState>(
    () => externalSort?.map((s) => ({ id: s.field, desc: s.dir === 'desc' })) ?? []
  )

  // externalSort가 변경될 때 내부 sorting state 동기화 (controlled 모드 지원)
  useEffect(() => {
    if (externalSort === undefined) return
    setSorting(externalSort.map((s) => ({ id: s.field, desc: s.dir === 'desc' })))
  }, [externalSort])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  // readFormat 공통코드 치환을 위한 store 직접 구독 (ARCHITECTURE.md §6 DataGrid 운영 규칙 — 승인된 예외)
  const commonCodeData = useCommonCodeStore((s) => s.data)
  /**
   * commonCodeData를 groupKey → (codeId → code) Map으로 캐싱하여 셀 렌더 시 O(1) 조회.
   * 기존 list.find()(O(n)) 방식의 O(rows × codes) 비용을 제거.
   */
  const commonCodeMap = useMemo(() => {
    const result = new Map<string, Map<string, { codeName?: string | null }>>()
    for (const [groupKey, list] of Object.entries(commonCodeData)) {
      if (!list) continue
      const inner = new Map<string, { codeName?: string | null }>()
      for (const c of list) {
        inner.set(String(c.codeId).toUpperCase(), c)
      }
      result.set(groupKey.toUpperCase(), inner)
    }
    return result
  }, [commonCodeData])
  const pinnedLeftIds = useMemo(
    () => columns.filter((c) => c.locked === true || c.locked === 'left').map((c) => c.field),
    [columns]
  )
  const pinnedRightIds = useMemo(
    () => columns.filter((c) => c.locked === 'right').map((c) => c.field),
    [columns]
  )

  /** 선택 열만 좌측 고정일 때 마지막 좌측 pin inset shadow 생략 */
  const suppressSelectionOnlyLeftPinShadow = Boolean(
    selectableConfig?.enabled && pinnedLeftIds.length === 0,
  )

  /**
   * Ref 패턴: memoized columnDefs 클로저에서 최신 상태를 읽기 위해 사용.
   * rowSelection / gridData 를 deps에 넣으면 체크박스 클릭마다 전체 컬럼이 재생성되므로
   * ref로 우회한다.
   */
  const rowSelectionRef = useRef<RowSelectionState>({})
  const gridDataRef = useRef<typeof gridData>([])
  const onSelectionChangeRef = useRef(onSelectionChange)
  const onHeaderSelectionChangeRef = useRef(onHeaderSelectionChange)
  /** onSelectionChange 중복 실행 방지: gridData 변경만으로 재실행 시 스킵 */
  const prevRowSelectionRef = useRef<RowSelectionState>(rowSelection)
  const selectedKeysRef = useRef<ReadonlySet<string> | undefined>(undefined)
  const disabledKeysRef = useRef<ReadonlySet<string> | undefined>(undefined)

  rowSelectionRef.current = rowSelection
  gridDataRef.current = gridData
  onSelectionChangeRef.current = onSelectionChange
  onHeaderSelectionChangeRef.current = onHeaderSelectionChange
  selectedKeysRef.current = resolvedSelectedKeys
  disabledKeysRef.current = disabledKeys

  /**
   * - resolvedSelectedKeys (`selectedKeys` 또는 `selectedKey`): 전체 `allData` 기준 rowSelection 동기화.
   * - 레거시: 둘 다 없고(`undefined`) 서버 `totalCount` 가 있을 때만 `selectedField` 를 gridData 에서 읽음.
   */
  useEffect(() => {
    if (!selectableConfig?.enabled) return
    if (resolvedSelectedKeys != null) {
      const next = rowSelectionFromSelectedKeys(
        allData as Record<string, unknown>[],
        dataItemKey,
        resolvedSelectedKeys,
      )
      setRowSelection((prev) => (isSameRowSelection(prev, next) ? prev : next))
      return
    }
    if (serverTotal === undefined) return
    const next = rowSelectionFromSelectedField(
      gridData as Record<string, unknown>[],
      selectedField,
      dataItemKey,
    )
    setRowSelection((prev) => (isSameRowSelection(prev, next) ? prev : next))
  }, [
    allData,
    gridData,
    selectedField,
    selectableConfig?.enabled,
    serverTotal,
    resolvedSelectedKeys,
    dataItemKey,
  ])

  useEffect(() => {
    if (!selectableConfig?.enabled || !onSelectionChangeRef.current) return
    // rowSelection이 실제로 변경된 경우에만 실행 (gridData만 변경된 순환 업데이트 방지)
    if (prevRowSelectionRef.current === rowSelection) return
    prevRowSelectionRef.current = rowSelection
    const selectedRows = allData.filter(
      (r) => rowSelection[String((r as Record<string, unknown>)[dataItemKey] ?? '')]
    )
    onSelectionChangeRef.current({
      selectedRows: selectedRows as T[],
      dataItems: selectedRows as T[],
    })
  }, [rowSelection, allData, selectableConfig?.enabled, dataItemKey])

  /**
   * 변경 범위를 최소화하기 위해 3단으로 분리.
   * - selectionColumn: selectableConfig / selectedField / dataItemKey 가 바뀔 때만 재생성
   * - expandColumn   : accordion 이 바뀔 때만 재생성
   * - dataColumns    : columns / sortable / commonCodeMap 이 바뀔 때만 재생성
   * 이전에는 하나의 deps 배열이었기 때문에 commonCodeMap 변경만으로도 selection·expand 컬럼이
   * 함께 재생성되어 TanStack Table 내부 상태(resize, sorting 등)가 초기화될 수 있었다.
   */
  const selectionColumn = useMemo<ColumnDef<Record<string, unknown>, unknown> | null>(() => {
    if (!selectableConfig?.enabled) return null
    return buildSelectionColumn({
      selectedField,
      dataItemKey,
      isSingleSelect: selectableConfig.mode === 'single',
      gridDataRef: gridDataRef as React.RefObject<Record<string, unknown>[]>,
      rowSelectionRef,
      selectedKeysRef,
      disabledKeysRef,
      onHeaderSelectionChangeRef,
      setRowSelection,
    })
  }, [selectableConfig?.enabled, selectableConfig?.mode, selectedField, dataItemKey])

  const expandColumn = useMemo<ColumnDef<Record<string, unknown>, unknown> | null>(() => {
    if (!accordion) return null
    return buildExpandColumn(accordionColumnWidth, accordionIconSize)
  }, [accordion, accordionColumnWidth, accordionIconSize])

  const dataColumns = useMemo<ColumnDef<Record<string, unknown>, unknown>[]>(
    () => buildDataColumns({ columns, sortable, commonCodeMap }),
    [columns, sortable, commonCodeMap],
  )

  const columnDefs = useMemo<ColumnDef<Record<string, unknown>, unknown>[]>(() => {
    const defs: ColumnDef<Record<string, unknown>, unknown>[] = []
    if (selectionColumn) defs.push(selectionColumn)
    if (expandColumn) defs.push(expandColumn)
    defs.push(...dataColumns)
    return defs
  }, [selectionColumn, expandColumn, dataColumns])

  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({})

  const table = useReactTable({
    data: gridData as Record<string, unknown>[],
    columns: columnDefs,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    ...(accordion && {
      getExpandedRowModel: getExpandedRowModel(),
      onExpandedChange: setExpanded,
    }),
    ...(resizable && { columnResizeMode: 'onChange' as const, onColumnSizingChange: setColumnSizing }),
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      rowSelection,
      ...(accordion && { expanded }),
      ...(resizable && { columnSizing }),
      columnPinning: {
        left: [
          ...(selectableConfig?.enabled ? [selectedField] : []),
          ...pinnedLeftIds,
        ],
        right: pinnedRightIds,
      },
    },
  })

  const handlePageChange = useCallback(
    (newPage: number) => {
      // Pagination 컴포넌트는 1-기반 — skip 변환: (page - 1) * pageSize
      const newSkip = (newPage - 1) * pageSize
      if (externalSkip === undefined) setInternalSkip(newSkip)
      onPageChange?.({ skip: newSkip, take: pageSize })
    },
    [externalSkip, pageSize, onPageChange],
  )

  const handleSort = useCallback(
    (columnId: string) => {
      setSorting((prev) => {
        const current = prev.find((s) => s.id === columnId)
        const next: SortingState = !current
          ? [{ id: columnId, desc: false }]
          : current.desc
            ? []
            : [{ id: columnId, desc: true }]
        onSortChange?.({
          sort: next.map((s) => ({ field: s.id, dir: s.desc ? 'desc' : 'asc' })),
        })
        return next
      })
    },
    [onSortChange],
  )

  const singleSelectRadioGroup = Boolean(
    selectableConfig?.enabled && selectableConfig.mode === 'single',
  )
  const singleSelectGroupValue = useMemo(() => {
    if (!singleSelectRadioGroup) return ''
    const fromState = Object.entries(rowSelection).find(([, v]) => v)?.[0]
    if (fromState) return fromState
    const rowMatch = gridData.find((r) => {
      const rec = r as Record<string, unknown>
      if (resolvedSelectedKeys != null) {
        const k = String(rec[dataItemKey] ?? '')
        return Boolean(k && resolvedSelectedKeys.has(k))
      }
      return Boolean(rec[selectedField])
    })
    // row.id === dataItemKey 값 (getRowId에 의해 결정)
    return rowMatch ? String((rowMatch as Record<string, unknown>)[dataItemKey] ?? '') : ''
  }, [singleSelectRadioGroup, rowSelection, gridData, selectedField, resolvedSelectedKeys, dataItemKey])

  const handleSingleSelectChange = useCallback((value: string) => {
    setRowSelection(value ? { [value]: true } : {})
  }, [])

  const scrollRef = useRef<HTMLDivElement>(null)

  const rows = table.getRowModel().rows

  const rowVirtualizer = useVirtualizer({
    count: virtualized && !isEmpty ? rows.length : 0,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 53,
    overscan: 5,
  })
  const virtualItems = rowVirtualizer.getVirtualItems()
  const totalVirtualSize = rowVirtualizer.getTotalSize()
  const topPadding = virtualItems[0]?.start ?? 0
  const bottomPadding = totalVirtualSize - (virtualItems[virtualItems.length - 1]?.end ?? 0)

  const leafColumns = table.getVisibleLeafColumns()
  const columnSizingState = table.getState().columnSizing

  /**
   * 셀 스타일(width/minWidth + pinning)을 **컬럼 단위로 안정적 객체 ref**로 캐시.
   * - 같은 컬럼의 셀은 매 렌더마다 동일 ref → memo(GridCell) 비교 통과 → 세로 스크롤 시
   *   virtualizer 재렌더에서도 기존 셀 리렌더링 차단.
   * - useMemo deps: leafColumns / pin shadow 옵션 / columnSizing(리사이즈 반영).
   */
  const pinnedStylesCache = useMemo(() => {
    const map = new Map<string, CSSProperties>()
    for (const col of leafColumns) {
      // columnSizingState 를 직접 참조해 리사이즈 시 cache 무효화를 보장.
      // 미리사이즈 컬럼은 col.getSize() 의 기본 사이즈 사용.
      const size = columnSizingState[col.id] ?? col.getSize()
      map.set(col.id, {
        width: size,
        minWidth: size,
        ...getCommonPinningStyles(col, { suppressLastLeftShadow: suppressSelectionOnlyLeftPinShadow }),
      })
    }
    return map
  }, [leafColumns, suppressSelectionOnlyLeftPinShadow, columnSizingState])

  /** 컬럼 구조(id·pinning) 변경 감지용 문자열 — MemoDataRow·MemoVirtualRow comparator 키.
   *  컬럼 리사이즈(size 변경)는 pinnedStylesCache ref 변경으로 감지하므로 getSize 포함 불필요. */
  const visibleColumnSignature = useMemo(
    () => leafColumns.map((c) => `${c.id}:${c.getIsPinned() ?? ''}`).join('|'),
    [leafColumns],
  )

  // header 높이를 측정하던 로직은 "빈 상태 overlay를 header 아래에 두는 구조"에서만 필요했는데,
  // 지금은 body 내부 overlay로 이동해서 불필요.

  const scrollAreaConstrained = !overflowVisible

  const dataGridTableBodyRows = isEmpty ? (
    <tr className="data-grid-norecords" aria-hidden>
      <td
        colSpan={leafColumns.length}
        className={cn(
          'h-[428px] bg-background p-0',
          !bordered &&
            !emptyNoBorder &&
            'border-b border-input'
        )}
      />

    </tr>
  ) : virtualized ? (
    <>
      {topPadding > 0 && (
        <tr aria-hidden>
          <td colSpan={leafColumns.length} style={{ height: topPadding }} className="!p-0 !border-0" />
        </tr>
      )}
      {virtualItems.map((vRow) => {
        const row = rows[vRow.index]
        const rowId = row.id
        const isSelected =
          rowSelection[rowId] ??
          (resolvedSelectedKeys != null
            ? Boolean(rowId && resolvedSelectedKeys.has(rowId))
            : Boolean(row.original[selectedField as keyof typeof row.original]))
        return (
          <MemoVirtualRow
            key={row.id}
            row={row}
            rowId={rowId}
            rowOriginal={row.original as Record<string, unknown>}
            isSelected={isSelected}
            isDisabled={disabledKeys?.has(rowId) ?? false}
            pinnedStylesCache={pinnedStylesCache}
            visibleColumnSignature={visibleColumnSignature}
            bordered={bordered}
            accordion={accordion}
            onRowClick={onRowClick as VirtualRowBaseProps['onRowClick']}
            rowTestId={rowTestId}
          />
        )
      })}
      {bottomPadding > 0 && (
        <tr aria-hidden>
          <td colSpan={leafColumns.length} style={{ height: bottomPadding }} className="!p-0 !border-0" />
        </tr>
      )}
    </>
  ) : (
    rows.map((row, rowIndex, allRows) => {
      const isLastBodyRow = rowIndex === allRows.length - 1
      // row.id === dataItemKey 값 (getRowId에 의해 결정)
      const rowId = row.id
      const isSelected =
        rowSelection[rowId] ??
        (resolvedSelectedKeys != null
          ? Boolean(rowId && resolvedSelectedKeys.has(rowId))
          : Boolean(row.original[selectedField as keyof typeof row.original]))
      const colSpan = row.getVisibleCells().length
      return (
        <MemoDataRow
          key={row.id}
          row={row}
          rowId={rowId}
          rowOriginal={row.original}
          isSelected={isSelected}
          isDisabled={disabledKeys?.has(rowId) ?? false}
          isExpanded={accordion ? row.getIsExpanded() : false}
          pinnedStylesCache={pinnedStylesCache}
          visibleColumnSignature={visibleColumnSignature}
          bordered={bordered}
          accordion={accordion}
          onRowClick={onRowClick as DataRowBaseProps['onRowClick']}
          rowTestId={rowTestId}
          isLastBodyRow={isLastBodyRow}
          colSpan={colSpan}
          renderExpandedContent={
            renderExpandedContent as DataRowBaseProps['renderExpandedContent']
          }
        />
      )
    })
  )

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col',
        overflowVisible && 'overflow-visible',
        className
      )}
      data-empty={isEmpty && !isLoading ? true : undefined}
      style={style}
    >
      <div
        className={cn(
          'relative',
          scrollAreaConstrained && 'flex min-h-0 flex-1 flex-col'
        )}
      >
        <div
          className={cn(
            'relative bg-white',
            scrollAreaConstrained && 'flex min-h-0 flex-1 flex-col overflow-hidden',
            !borderless && 'border border-input',
            bordered && 'rounded-b-xl overflow-hidden',
            roundedTop && 'rounded-t-xl',
          )}
        >
          {/* 단일 테이블: thead sticky + 세로 스크롤(부모에 고정 높이 있을 때 flex-1/min-h-0로 영역 확보).
              data-grid-scroll: index.css 에서 트랙 색을 thead 의 muted 로 override → thead 우측 스크롤바 영역 자연스럽게 이어짐 */}
          <div
            ref={scrollRef}
            className={cn(
              'data-grid-scroll overflow-x-auto',
              scrollAreaConstrained
                ? isEmpty
                  ? 'min-h-0 flex-1 overflow-y-hidden'
                  : 'min-h-0 flex-1 overflow-y-auto'
                : 'overflow-y-hidden',
            )}
          >
            <table
              className={cn(
                'table-fixed border-separate border-spacing-0',
                resizable || pinnedLeftIds.length > 0 || pinnedRightIds.length > 0
                  ? 'min-w-full'
                  : 'w-full',
              )}
            >
              <colgroup>
                {leafColumns.map((c, colIndex) => (
                  <col key={`${c.id}_${colIndex}`} style={{ width: c.getSize(), minWidth: c.getSize() }} />
                ))}
              </colgroup>
              <thead className="sticky top-0 z-[2] bg-muted">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header, headerIndex) => {
                      const { column } = header
                      const isSortable = column.getCanSort()
                      const isPinned = column.getIsPinned()
                      const sorted = sorting.find((s) => s.id === column.id)
                      const headerMeta = header.column.columnDef.meta as {
                        isCheckbox?: boolean
                        isSelection?: boolean
                      }
                      const isCompactControlHeader = Boolean(
                        headerMeta?.isCheckbox || headerMeta?.isSelection,
                      )
                      return (
                        <th
                          key={`${header.id}_${headerIndex}`}
                          style={{
                            width: header.getSize(),
                            minWidth: header.getSize(),
                            ...(pinnedStylesCache.get(column.id) ?? {}),
                          }}
                          className={cn(
                            'text-body-3 text-gray-2 px-3.5 py-3.5 border-b border-input',
                            'text-center whitespace-nowrap bg-muted',
                            isSortable && 'cursor-pointer select-none hover:bg-disabled',
                            isPinned && 'sticky z-[3]',
                            bordered && header.index !== 0 && 'border-l border-input',
                            isCompactControlHeader && 'leading-[0]',
                            borderless && 'border-t',
                            resizable && !isPinned && 'relative',
                          )}
                          data-sorted={sorted ? 'true' : undefined}
                          onClick={() => isSortable && handleSort(column.id)}
                        >
                          <span className="inline-flex items-center gap-px">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted && (
                              <span className={cn('inline-flex', sorted ? 'text-primary' : 'text-gray-2')}>
                                {sorted.desc ? <SortDescIcon /> : <SortAscIcon />}
                              </span>
                            )}
                          </span>
                          {resizable && !isCompactControlHeader && (
                            <div
                              onMouseDown={header.getResizeHandler()}
                              onTouchStart={header.getResizeHandler()}
                              onClick={(e) => e.stopPropagation()}
                              className={cn(
                                'absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none',
                                'bg-transparent hover:bg-primary/40',
                                header.column.getIsResizing() && 'bg-primary/60',
                              )}
                            />
                          )}
                        </th>
                      )
                    })}
                  </tr>
                ))}
              </thead>
              {singleSelectRadioGroup ? (
                <RadioGroup
                  asChild
                  value={singleSelectGroupValue}
                  onValueChange={handleSingleSelectChange}
                >
                  <tbody>{dataGridTableBodyRows}</tbody>
                </RadioGroup>
              ) : (
                <tbody>{dataGridTableBodyRows}</tbody>
              )}
            </table>

          </div>
          {isLoading && (
            <div
              role="status"
              className="pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center bg-background/60"
            >
              <LoadingSpinner />
            </div>
          )}
          {isEmpty && !isLoading && (
            <div
              role="status"
              className="pointer-events-none absolute inset-0 z-[4] flex flex-col items-center justify-center px-4 py-12"
            >
              {children ?? <DataGridEmpty />}
            </div>
          )}
        </div>
      </div>

      {pageable && totalCount > pageSize && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.max(totalPages, 1)}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          className="mt-6 shrink-0"
        />
      )}
    </div>
  )
}

DataGridInner.displayName = 'DataGrid'

export const DataGrid = memo(DataGridInner) as typeof DataGridInner
