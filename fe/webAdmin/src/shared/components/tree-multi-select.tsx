import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import { Checkbox } from "@/shared/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"

import type { TreeDataItem } from "./tree-list"

// --- tree-multi-select-state (병합: Fast Refresh 위반 방지를 위해 non-exported) ---

type NodeTriState = "checked" | "unchecked" | "indeterminate"

/** 직계 자식 기준으로 재귀적으로 3-state 계산 (리프는 selectedIds 직접 조회) */
const getNodeState = (
  item: TreeDataItem,
  selectedIds: ReadonlySet<string>
): NodeTriState => {
  if (!item.children?.length) {
    return selectedIds.has(item.id) ? "checked" : "unchecked"
  }
  const childStates = item.children.map((child) =>
    getNodeState(child, selectedIds)
  )
  const allChecked = childStates.every((s) => s === "checked")
  const noneChecked = childStates.every((s) => s === "unchecked")
  if (allChecked) return "checked"
  if (noneChecked) return "unchecked"
  return "indeterminate"
}

const collectDescendantLeafIds = (item: TreeDataItem): string[] => {
  if (!item.children?.length) return [item.id]
  return item.children.flatMap(collectDescendantLeafIds)
}

const buildIdIndex = (
  items: TreeDataItem[],
  map = new Map<string, TreeDataItem>()
): Map<string, TreeDataItem> => {
  for (const it of items) {
    map.set(it.id, it)
    if (it.children?.length) buildIdIndex(it.children, map)
  }
  return map
}

/** 외부 value에 부모 id만 있는 경우 등 → 리프 id 집합으로 정규화 */
const canonicalizeSelectedIds = (
  roots: TreeDataItem[],
  rawIds: string[]
): Set<string> => {
  const map = buildIdIndex(roots)
  const out = new Set<string>()
  for (const id of rawIds) {
    const node = map.get(id)
    if (!node) {
      out.add(id)
      continue
    }
    if (!node.children?.length) {
      out.add(id)
      continue
    }
    for (const lid of collectDescendantLeafIds(node)) {
      out.add(lid)
    }
  }
  return out
}

const computeNextSelection = (
  prev: ReadonlySet<string>,
  item: TreeDataItem,
  checked: boolean
): Set<string> => {
  const next = new Set(prev)
  const leafIds = collectDescendantLeafIds(item)
  if (checked) {
    for (const id of leafIds) next.add(id)
  } else {
    for (const id of leafIds) next.delete(id)
  }
  return next
}

const collectSelectedLeafLabels = (
  items: TreeDataItem[],
  selectedIds: ReadonlySet<string>
): string[] => {
  const labels: string[] = []
  const walk = (nodes: TreeDataItem[]) => {
    for (const node of nodes) {
      if (!node.children?.length) {
        if (selectedIds.has(node.id)) labels.push(node.name)
      } else {
        walk(node.children)
      }
    }
  }
  walk(items)
  return labels
}

/** 전체 트리 전위 순회 인덱스 — expand 변경 시 가시 행만 필터 (DFS 비용은 data 변경 시 1회) */
type FlatTreeRow = {
  id: string
  item: TreeDataItem
  level: number
  hasChildren: boolean
  parentId: string | null
  ancestorIds: readonly string[]
}

const buildFlatTreeIndex = (data: TreeDataItem[] | TreeDataItem): FlatTreeRow[] => {
  const rows: FlatTreeRow[] = []
  const walk = (
    nodes: TreeDataItem[],
    parentId: string | null,
    level: number,
    ancestors: string[]
  ) => {
    for (const node of nodes) {
      const hasChildren = !!node.children?.length
      rows.push({
        id: node.id,
        item: node,
        level,
        hasChildren,
        parentId,
        ancestorIds: ancestors,
      })
      if (hasChildren && node.children) {
        walk(node.children, node.id, level + 1, [...ancestors, node.id])
      }
    }
  }
  walk(Array.isArray(data) ? data : [data], null, 0, [])
  return rows
}

const toFlatVisible = (
  rows: FlatTreeRow[],
  expandedIds: ReadonlySet<string>
): FlatVisibleItem[] => {
  const visible = rows.filter((r) =>
    r.ancestorIds.every((aid) => expandedIds.has(aid))
  )
  const idToIdx = new Map(visible.map((r, i) => [r.id, i]))
  return visible.map((r) => ({
    id: r.id,
    item: r.item,
    level: r.level,
    hasChildren: r.hasChildren,
    parentIndex:
      r.parentId != null ? idToIdx.get(r.parentId) ?? null : null,
  }))
}

export type TreeMultiSelectRenderItemParams = {
  item: TreeDataItem
  level: number
  isLeaf: boolean
  isChecked: boolean
  isIndeterminate: boolean
  isOpen?: boolean
  hasChildren: boolean
}

export type TreeMultiSelectProps = Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange"
> & {
  data: TreeDataItem[] | TreeDataItem
  value?: string[]
  onChange?: (selectedIds: string[]) => void
  expandAll?: boolean
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  renderItem?: (params: TreeMultiSelectRenderItemParams) => React.ReactNode
  /** 버튼에 표시될 placeholder */
  placeholder?: string
  /** 버튼의 너비 */
  width?: string
  /** 비활성화 여부 */
  disabled?: boolean
  /** 에러 상태 */
  error?: boolean
  /** 드롭다운 콘텐츠의 가로 넓이 (Tailwind 클래스, 예: "w-[41.6rem]", 기본값: trigger 버튼 너비) */
  contentWidth?: string
  /**
   * 드롭다운 최대 높이. `max-h-[336px]` 또는 `h-[20rem]` 형태 — 내부에서 값만 파싱해
   * 뷰포트(`--radix-popover-content-available-height`)와 min 처리 후 PopoverContent에 적용
   */
  contentHeight?: string
}

const parseContentHeightCap = (contentHeight: string): string => {
  const maxH = /^max-h-\[(.+)\]$/.exec(contentHeight)
  if (maxH) return maxH[1]
  const h = /^h-\[(.+)\]$/.exec(contentHeight)
  if (h) return h[1]
  return "32rem"
}

/** 열린 노드 기준 보이는 트리 아이템 순서(평면 목록). 키보드 네비게이션용 */
type FlatVisibleItem = {
  id: string
  item: TreeDataItem
  level: number
  hasChildren: boolean
  parentIndex: number | null
}

/** 전체 트리 노드의 3-state를 한 번에 계산해 Map으로 캐싱 */
const useNodeStateMap = (
  roots: TreeDataItem[],
  selectedIds: ReadonlySet<string>
): ReadonlyMap<string, NodeTriState> => {
  return useMemo(() => {
    const map = new Map<string, NodeTriState>()
    const walk = (items: TreeDataItem[]) => {
      for (const item of items) {
        map.set(item.id, getNodeState(item, selectedIds))
        if (item.children?.length) walk(item.children)
      }
    }
    walk(roots)
    return map
  }, [roots, selectedIds])
}

export const TreeMultiSelect = ({
  data,
  value = [],
  onChange,
  expandAll,
  defaultLeafIcon,
  defaultNodeIcon,
  renderItem,
  placeholder = "Select...",
  width = "w-full",
  disabled = false,
  error = false,
  contentWidth,
  contentHeight = "max-h-[32rem]",
}: TreeMultiSelectProps) => {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listScrollRef = useRef<HTMLDivElement>(null)
  const [triggerWidth, setTriggerWidth] = useState<number | undefined>()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const roots = Array.isArray(data) ? data : [data]
    return canonicalizeSelectedIds(roots, value)
  })
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(
    new Set()
  )
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null)

  const roots = useMemo(() => (Array.isArray(data) ? data : [data]), [data])

  const flatTreeIndex = useMemo(() => buildFlatTreeIndex(data), [data])

  const flatVisible = useMemo(
    () => toFlatVisible(flatTreeIndex, expandedItemIds),
    [flatTreeIndex, expandedItemIds]
  )

  const nodeStateMap = useNodeStateMap(roots, selectedIds)

  const panelHeightCap = useMemo(
    () => parseContentHeightCap(contentHeight),
    [contentHeight]
  )

  /** 너비만 Content에 — 높이 제한은 자식 스크롤 박스에 둠 (flex-1 붕괴로 패널 높이 0 방지) */
  const popoverWidthStyle = useMemo(
    () =>
      ({
        ...(contentWidth
          ? {}
          : {
              minWidth: triggerWidth,
              width: "max-content",
              maxWidth: "min(calc(100vw - 2rem), 28rem)",
            }),
      }) satisfies React.CSSProperties,
    [contentWidth, triggerWidth]
  )

  const listScrollBoxStyle = useMemo(
    () =>
      ({
        maxHeight: `min(${panelHeightCap}, var(--radix-popover-content-available-height, 100dvh))`,
        overflowX: "hidden" as const,
        overflowY: "auto" as const,
      }) satisfies React.CSSProperties,
    [panelHeightCap]
  )

  useEffect(() => {
    if (triggerRef.current) {
      setTriggerWidth(triggerRef.current.offsetWidth)
    }
  }, [open])

  /** MultiSelectBox와 동일: Portal 렌더 후 패널 안으로 포커스 (setTimeout 0만으로 부족할 때 50ms 재시도) */
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => {
      const firstId = flatVisible[0]?.id
      if (!firstId) return
      const root = listScrollRef.current
      if (!root) return
      for (const n of root.querySelectorAll("[data-tree-item-id]")) {
        if (
          n instanceof HTMLElement &&
          n.getAttribute("data-tree-item-id") === firstId
        ) {
          n.focus()
          break
        }
      }
    }, 50)
    return () => window.clearTimeout(id)
  }, [open, flatVisible])

  useEffect(() => {
    if (!open) {
      setFocusedItemId(null)
      return
    }
    setFocusedItemId((prev) => {
      const stillVisible =
        prev !== null && flatVisible.some((f) => f.id === prev)
      if (!stillVisible) return flatVisible[0]?.id ?? null
      return prev
    })
  }, [open, flatVisible])

  useEffect(() => {
    setSelectedIds(canonicalizeSelectedIds(roots, value))
  }, [roots, value])

  // onChange를 ref로 보관해 stale closure 방지
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const handleToggle = useCallback(
    (item: TreeDataItem, checked: boolean) => {
      setSelectedIds((prev) => {
        const next = computeNextSelection(prev, item, checked)
        onChangeRef.current?.(Array.from(next))
        return next
      })
    },
    []
  )

  const handleToggleExpand = useCallback((itemId: string) => {
    setExpandedItemIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(itemId)) {
        newSet.delete(itemId)
      } else {
        newSet.add(itemId)
      }
      return newSet
    })
  }, [])

  useEffect(() => {
    if (expandAll) {
      setExpandedItemIds(new Set(flatTreeIndex.map((r) => r.id)))
    }
  }, [expandAll, flatTreeIndex])

  const displayText = useMemo(() => {
    if (value.length === 0) return placeholder

    const selectedLabels = collectSelectedLeafLabels(roots, selectedIds)

    if (selectedLabels.length === 0) return placeholder
    if (selectedLabels.length === 1) return selectedLabels[0]

    return `${selectedLabels[0]} 외 ${selectedLabels.length - 1}`
  }, [value, placeholder, roots, selectedIds])

  const handleTreeKeyDown = useCallback(
    (e: React.KeyboardEvent, itemId: string) => {
      const index = flatVisible.findIndex((f) => f.id === itemId)
      if (index < 0) return
      const row = flatVisible[index]
      const isOpen = expandedItemIds.has(itemId)
      const nodeState = nodeStateMap.get(itemId) ?? "unchecked"
      const isFullyChecked = nodeState === "checked"

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault()
          if (index < flatVisible.length - 1) {
            setFocusedItemId(flatVisible[index + 1].id)
          }
          break
        case "ArrowUp":
          e.preventDefault()
          if (index > 0) {
            setFocusedItemId(flatVisible[index - 1].id)
          }
          break
        case "Home":
          e.preventDefault()
          if (flatVisible.length > 0) {
            setFocusedItemId(flatVisible[0].id)
          }
          break
        case "End":
          e.preventDefault()
          if (flatVisible.length > 0) {
            setFocusedItemId(flatVisible[flatVisible.length - 1].id)
          }
          break
        case "ArrowRight":
          e.preventDefault()
          if (row.hasChildren && !isOpen) {
            handleToggleExpand(itemId)
          } else if (
            row.hasChildren &&
            isOpen &&
            index + 1 < flatVisible.length
          ) {
            setFocusedItemId(flatVisible[index + 1].id)
          }
          break
        case "ArrowLeft":
          e.preventDefault()
          if (row.hasChildren && isOpen) {
            handleToggleExpand(itemId)
          } else if (row.parentIndex !== null) {
            setFocusedItemId(flatVisible[row.parentIndex].id)
          }
          break
        case "Enter":
          e.preventDefault()
          if (row.hasChildren) {
            handleToggleExpand(itemId)
          } else {
            handleToggle(row.item, !isFullyChecked)
          }
          break
        case " ":
          e.preventDefault()
          handleToggle(row.item, nodeState !== "checked")
          break
        default:
          break
      }
    },
    [
      flatVisible,
      expandedItemIds,
      nodeStateMap,
      handleToggleExpand,
      handleToggle,
    ]
  )

  return (
    <Popover modal={false} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            width,
            "rounded-sm bg-white text-body-4 flex items-center gap-2 transition-colors h-10 px-4",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            disabled
              ? "bg-disabled text-disabled-foreground cursor-not-allowed border border-border"
              : error
                ? "text-foreground border border-danger"
                : value.length > 0
                  ? "bg-primary-10 border border-primary-100 text-primary-100"
                  : cn(
                      "text-foreground",
                      open ? "!border border-primary-gradient" : "border border-border"
                    )
          )}
        >
          <span
            className={cn(
              value.length === 0 && "text-disabled-foreground",
              "truncate flex-1 min-w-0 text-left"
            )}
          >
            {displayText}
          </span>
          <img
            src="/images/common/icon_nav_arrow_down.svg"
            alt="arrow down"
            className={cn(
              "transition-transform shrink-0",
              open && "rotate-180",
              disabled && "opacity-50"
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        style={popoverWidthStyle}
        onOpenAutoFocus={(e: Event) => {
          e.preventDefault()
          window.setTimeout(() => {
            const firstId = flatVisible[0]?.id
            if (!firstId) return
            setFocusedItemId(firstId)
            const root = listScrollRef.current
            if (!root) return
            for (const n of root.querySelectorAll("[data-tree-item-id]")) {
              if (
                n instanceof HTMLElement &&
                n.getAttribute("data-tree-item-id") === firstId
              ) {
                n.focus()
                break
              }
            }
          }, 0)
        }}
        className={cn("p-2 shadow-default", contentWidth && contentWidth)}
      >
        <div
          ref={listScrollRef}
          style={listScrollBoxStyle}
          className={cn(
            "[&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-track]:mr-1",
            "[&::-webkit-scrollbar-thumb]:bg-gray-3 [&::-webkit-scrollbar-thumb]:rounded-full",
            "[&::-webkit-scrollbar-thumb]:border-4 [&::-webkit-scrollbar-thumb]:border-solid",
            "[&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-clip-padding"
          )}
        >
          <TreeMultiSelectItem
            data={data}
            selectedIds={selectedIds}
            expandedItemIds={expandedItemIds}
            focusedItemId={focusedItemId}
            nodeStateMap={nodeStateMap}
            onTreeKeyDown={handleTreeKeyDown}
            onItemToggle={handleToggle}
            onItemToggleExpand={handleToggleExpand}
            defaultLeafIcon={defaultLeafIcon}
            defaultNodeIcon={defaultNodeIcon}
            renderItem={renderItem}
            level={0}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

TreeMultiSelect.displayName = "TreeMultiSelect"

type TreeMultiSelectItemProps = {
  data: TreeDataItem[] | TreeDataItem
  selectedIds: Set<string>
  expandedItemIds: Set<string>
  focusedItemId: string | null
  nodeStateMap: ReadonlyMap<string, NodeTriState>
  onTreeKeyDown: (e: React.KeyboardEvent, itemId: string) => void
  onItemToggle: (item: TreeDataItem, checked: boolean) => void
  onItemToggleExpand: (itemId: string) => void
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  renderItem?: (params: TreeMultiSelectRenderItemParams) => React.ReactNode
  level?: number
  className?: string
}

const TreeMultiSelectItem = ({
  className,
  data,
  selectedIds,
  expandedItemIds,
  focusedItemId,
  nodeStateMap,
  onTreeKeyDown,
  onItemToggle,
  onItemToggleExpand,
  defaultLeafIcon,
  defaultNodeIcon,
  renderItem,
  level,
}: TreeMultiSelectItemProps) => {
  const items = Array.isArray(data) ? data : [data]
  const setSize = items.length

  return (
    <div
      role="tree"
      aria-multiselectable="true"
      className={className}
    >
      {items.map((item, index) => {
        const hasChildren = !!item.children?.length
        const isOpen = expandedItemIds.has(item.id)
        const state = nodeStateMap.get(item.id) ?? "unchecked"
        const isChecked = state === "checked"
        const isIndeterminateState = state === "indeterminate"
        const posInSet = index + 1

        if (hasChildren) {
          return (
            <TreeMultiSelectNodeMemo
              key={item.id}
              item={item}
              level={level ?? 0}
              selectedIds={selectedIds}
              expandedItemIds={expandedItemIds}
              isOpen={isOpen}
              isChecked={isChecked}
              isIndeterminate={isIndeterminateState}
              focusedItemId={focusedItemId}
              nodeStateMap={nodeStateMap}
              onTreeKeyDown={onTreeKeyDown}
              onItemToggle={onItemToggle}
              onItemToggleExpand={onItemToggleExpand}
              defaultNodeIcon={defaultNodeIcon}
              defaultLeafIcon={defaultLeafIcon}
              renderItem={renderItem}
              ariaSetSize={setSize}
              ariaPosInSet={posInSet}
            />
          )
        }
        return (
          <TreeMultiSelectLeafMemo
            key={item.id}
            item={item}
            level={level ?? 0}
            isChecked={isChecked}
            focusedItemId={focusedItemId}
            onTreeKeyDown={onTreeKeyDown}
            onItemToggle={onItemToggle}
            defaultLeafIcon={defaultLeafIcon}
            renderItem={renderItem}
            ariaSetSize={setSize}
            ariaPosInSet={posInSet}
          />
        )
      })}
    </div>
  )
}
TreeMultiSelectItem.displayName = "TreeMultiSelectItem"

interface TreeMultiSelectNodeProps {
  item: TreeDataItem
  level: number
  selectedIds: Set<string>
  expandedItemIds: Set<string>
  isOpen: boolean
  isChecked: boolean
  isIndeterminate: boolean
  focusedItemId: string | null
  nodeStateMap: ReadonlyMap<string, NodeTriState>
  onTreeKeyDown: (e: React.KeyboardEvent, itemId: string) => void
  onItemToggle: (item: TreeDataItem, checked: boolean) => void
  onItemToggleExpand: (itemId: string) => void
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  renderItem?: (params: TreeMultiSelectRenderItemParams) => React.ReactNode
  ariaSetSize: number
  ariaPosInSet: number
}

const TreeMultiSelectNode = ({
  item,
  level,
  selectedIds,
  expandedItemIds,
  isOpen,
  isChecked,
  isIndeterminate,
  focusedItemId,
  nodeStateMap,
  onTreeKeyDown,
  onItemToggle,
  onItemToggleExpand,
  defaultNodeIcon,
  defaultLeafIcon,
  renderItem,
  ariaSetSize,
  ariaPosInSet,
}: TreeMultiSelectNodeProps) => {
  const hasChildren = !!item.children?.length
  const paddingLeft = level * 28 + 12
  const ariaLevel = level + 1

  const handleCheckboxChange = (checked: boolean) => {
    onItemToggle(item, checked)
  }

  const handleExpandClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onItemToggleExpand(item.id)
  }

  const handleItemClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-stop-tree-toggle]")) return
    if (hasChildren) {
      onItemToggleExpand(item.id)
    }
  }

  const handleCheckboxAreaClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-stop-tree-toggle]")) return
    if (hasChildren) {
      onItemToggleExpand(item.id)
    }
    e.stopPropagation()
  }

  const ariaChecked: boolean | "mixed" = isIndeterminate
    ? "mixed"
    : isChecked

  return (
    <div>
      <div
        role="treeitem"
        data-tree-item-id={item.id}
        aria-level={ariaLevel}
        aria-setsize={ariaSetSize}
        aria-posinset={ariaPosInSet}
        aria-expanded={isOpen}
        aria-selected={isChecked || isIndeterminate}
        aria-checked={ariaChecked}
        tabIndex={focusedItemId === item.id ? 0 : -1}
        className={cn(
          "py-2.5 flex flex-1 gap-4 w-full items-center transition-colors cursor-pointer rounded-md hover:bg-primary-10",
          item.className
        )}
        style={{ paddingLeft: `${paddingLeft}px` }}
        onClick={handleItemClick}
        onKeyDown={(e) => onTreeKeyDown(e, item.id)}
      >
        <div
          className="flex items-center gap-3 flex-1 min-w-0"
          onClick={handleCheckboxAreaClick}
        >
          <span data-stop-tree-toggle className="inline-flex">
            <Checkbox
              id={`tree-checkbox-${item.id}`}
              checked={isChecked}
              onCheckedChange={(v: boolean | "indeterminate") => {
                if (v === "indeterminate") return
                handleCheckboxChange(v === true)
              }}
              onClick={(e: React.MouseEvent<HTMLButtonElement>) => e.stopPropagation()}
            />
          </span>
          {renderItem ? (
            renderItem({
              item,
              level,
              isLeaf: false,
              isChecked,
              isIndeterminate,
              isOpen,
              hasChildren,
            })
          ) : (
            <>
              <TreeIcon
                item={item}
                isOpen={isOpen}
                default={defaultNodeIcon}
              />
              <span className="text-body-5 text-gray-3">{item.name}</span>
            </>
          )}
        </div>
        {item.actions && (
          <div
            className="shrink-0"
            data-stop-tree-toggle
            onClick={(e) => e.stopPropagation()}
          >
            {item.actions}
          </div>
        )}
        <button
          type="button"
          data-stop-tree-toggle
          onClick={handleExpandClick}
          className="shrink-0 flex items-center justify-center w-4 h-4 ml-auto mr-3"
          aria-label={isOpen ? "접기" : "펼치기"}
        >
          <img
            src="/images/common/icon_nav_arrow_down.svg"
            alt="arrow"
            className={cn(
              "w-4 h-4 transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
        </button>
      </div>
      <div
        className={cn(
          "grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-in-out",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden",
            !isOpen && "pointer-events-none"
          )}
        >
          <TreeMultiSelectItem
            data={item.children!}
            selectedIds={selectedIds}
            expandedItemIds={expandedItemIds}
            focusedItemId={focusedItemId}
            nodeStateMap={nodeStateMap}
            onTreeKeyDown={onTreeKeyDown}
            onItemToggle={onItemToggle}
            onItemToggleExpand={onItemToggleExpand}
            defaultLeafIcon={defaultLeafIcon}
            defaultNodeIcon={defaultNodeIcon}
            renderItem={renderItem}
            level={level + 1}
          />
        </div>
      </div>
    </div>
  )
}
TreeMultiSelectNode.displayName = "TreeMultiSelectNode"

const TreeMultiSelectNodeMemo = React.memo(TreeMultiSelectNode)
TreeMultiSelectNodeMemo.displayName = "TreeMultiSelectNodeMemo"

interface TreeMultiSelectLeafProps {
  item: TreeDataItem
  level: number
  isChecked: boolean
  focusedItemId: string | null
  onTreeKeyDown: (e: React.KeyboardEvent, itemId: string) => void
  onItemToggle: (item: TreeDataItem, checked: boolean) => void
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  renderItem?: (params: TreeMultiSelectRenderItemParams) => React.ReactNode
  ariaSetSize: number
  ariaPosInSet: number
}

const TreeMultiSelectLeaf = ({
  item,
  level,
  isChecked,
  focusedItemId,
  onTreeKeyDown,
  onItemToggle,
  defaultLeafIcon,
  renderItem,
  ariaSetSize,
  ariaPosInSet,
}: TreeMultiSelectLeafProps) => {
  const paddingLeft = level * 28 + 12
  const ariaLevel = level + 1

  const handleCheckboxChange = (checked: boolean) => {
    onItemToggle(item, checked)
  }

  return (
    <div
      role="treeitem"
      data-tree-item-id={item.id}
      aria-level={ariaLevel}
      aria-setsize={ariaSetSize}
      aria-posinset={ariaPosInSet}
      aria-selected={isChecked}
      aria-checked={isChecked}
      tabIndex={focusedItemId === item.id ? 0 : -1}
      className={cn(
        "py-2.5 flex text-left items-center cursor-pointer rounded-md hover:bg-primary-10",
        item.disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        item.className
      )}
      style={{ paddingLeft: `${paddingLeft}px` }}
      onKeyDown={(e) => onTreeKeyDown(e, item.id)}
    >
      <div
        className="flex items-center gap-3 flex-1 min-w-0"
        onClick={(e) => {
          e.stopPropagation()
          if (!item.disabled) {
            handleCheckboxChange(!isChecked)
          }
        }}
      >
        <span data-stop-tree-toggle className="inline-flex">
          <Checkbox
            id={`tree-checkbox-${item.id}`}
            checked={isChecked}
            onCheckedChange={handleCheckboxChange}
            disabled={item.disabled}
            onClick={(e: React.MouseEvent<HTMLButtonElement>) => e.stopPropagation()}
          />
        </span>
        {renderItem ? (
          renderItem({
            item,
            level,
            isLeaf: true,
            isChecked,
            isIndeterminate: false,
            hasChildren: false,
          })
        ) : (
          <>
            <TreeIcon item={item} default={defaultLeafIcon} />
            <span className="text-body-5 text-gray-3">{item.name}</span>
          </>
        )}
      </div>
      {item.actions && (
        <div
          className="shrink-0"
          data-stop-tree-toggle
          onClick={(e) => e.stopPropagation()}
        >
          {item.actions}
        </div>
      )}
    </div>
  )
}
TreeMultiSelectLeaf.displayName = "TreeMultiSelectLeaf"

const TreeMultiSelectLeafMemo = React.memo(TreeMultiSelectLeaf)
TreeMultiSelectLeafMemo.displayName = "TreeMultiSelectLeafMemo"

const TreeIcon = ({
  item,
  isOpen,
  default: defaultIcon,
}: {
  item: TreeDataItem
  isOpen?: boolean
  default?: React.ComponentType<{ className?: string }>
}) => {
  let Icon: React.ComponentType<{ className?: string }> | undefined =
    defaultIcon
  if (isOpen && item.openIcon) {
    Icon = item.openIcon
  } else if (item.icon) {
    Icon = item.icon
  }
  return Icon ? <Icon className="h-1 w-1 shrink-0 mr-0.5" /> : null
}
TreeIcon.displayName = "TreeIcon"
