import { cva } from "class-variance-authority"
import { useCallback, useEffect, useMemo, useState } from "react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import { AccordionPrimitive } from "@/shared/primitives/accordion"
const treeVariants = cva(
  "group before:absolute before:rounded-md before:left-0 before:w-full before:opacity-0 before:bg-accent/70 before:h-5 before:-z-10"
)

const selectedTreeVariants = cva(
  "bg-primary-80"
)

const dragOverVariants = cva(
  "before:opacity-100 before:bg-primary/20 text-primary-foreground"
)

export interface TreeDataItem {
  id: string
  name: string
  icon?: React.ComponentType<{ className?: string }>
  selectedIcon?: React.ComponentType<{ className?: string }>
  openIcon?: React.ComponentType<{ className?: string }>
  children?: TreeDataItem[]
  actions?: React.ReactNode
  onClick?: () => void
  draggable?: boolean
  droppable?: boolean
  disabled?: boolean
  className?: string
}

export type TreeRenderItemParams = {
  item: TreeDataItem
  level: number
  isLeaf: boolean
  isSelected: boolean
  isOpen?: boolean
  hasChildren: boolean
}

export type TreeListProps = React.HTMLAttributes<HTMLDivElement> & {
  data: TreeDataItem[] | TreeDataItem
  initialSelectedItemId?: string
  /** Controlled: 외부에서 선택 항목 id를 직접 제어. 넘기면 내부 state보다 우선. */
  selectedItemId?: string
  /** Controlled: 외부에서 열어둘 노드 id 목록. 넘기면 내부 expand 계산을 대체. */
  expandedIds?: string[]
  onSelectChange?: (item: TreeDataItem | undefined) => void
  expandAll?: boolean
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  onDocumentDrag?: (sourceItem: TreeDataItem, targetItem: TreeDataItem) => void
  renderItem?: (params: TreeRenderItemParams) => React.ReactNode
}

// selectedItemId·expandedItemIds 를 Context 로 공급해 TreeItem 이 구독하고
// TreeNode 는 boolean 으로만 받아 React.memo 가 효과적으로 동작하게 한다.
interface TreeSelectionContextValue {
  selectedItemId: string | undefined
  expandedItemIds: string[]
}

const TreeSelectionContext = React.createContext<TreeSelectionContextValue>({
  selectedItemId: undefined,
  expandedItemIds: [],
})

export const TreeList = React.forwardRef<HTMLDivElement, TreeListProps>(
  (
    {
      data,
      initialSelectedItemId,
      selectedItemId: controlledSelectedId,
      expandedIds: controlledExpandedIds,
      onSelectChange,
      expandAll,
      defaultLeafIcon,
      defaultNodeIcon,
      className,
      onDocumentDrag,
      renderItem,
    ...props
    },
    ref
  ) => {
    const [internalSelectedId, setInternalSelectedId] = useState<string | undefined>(initialSelectedItemId)
    // controlled prop이 넘어오면 우선, 없으면 내부 state 사용
    const resolvedSelectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId

    const [draggedItem, setDraggedItem] = useState<TreeDataItem | null>(null)

    const handleSelectChange = useCallback(
      (item: TreeDataItem | undefined) => {
        setInternalSelectedId(item?.id)
        if (onSelectChange) {
          onSelectChange(item)
        }
      },
      [onSelectChange]
    )

    const handleDragStart = useCallback((item: TreeDataItem) => {
      setDraggedItem(item)
    }, [])

    const handleDrop = useCallback((targetItem: TreeDataItem) => {
      if (draggedItem && onDocumentDrag && draggedItem.id !== targetItem.id) {
        onDocumentDrag(draggedItem, targetItem)
      }
      setDraggedItem(null)
    }, [draggedItem, onDocumentDrag])

    const expandedItemIds = useMemo(() => {
      // controlled expandedIds가 있으면 그대로 사용
      if (controlledExpandedIds) return controlledExpandedIds

      const targetId = resolvedSelectedId
      if (!targetId) return [] as string[]

      const ids: string[] = []

      const walkTreeItems = (
        items: TreeDataItem[] | TreeDataItem,
        targetId: string
      ): boolean | void => {
        if (Array.isArray(items)) {
          for (let i = 0; i < items.length; i++) {
            ids.push(items[i].id)
            if (walkTreeItems(items[i], targetId) && !expandAll) {
              return true
            }
            if (!expandAll) ids.pop()
          }
        } else if (!expandAll && items.id === targetId) {
          return true
        } else if (items.children) {
          return walkTreeItems(items.children, targetId)
        }
      }

      walkTreeItems(data, targetId)
      return ids
    }, [data, expandAll, resolvedSelectedId, controlledExpandedIds])

    const contextValue = useMemo(
      () => ({ selectedItemId: resolvedSelectedId, expandedItemIds }),
      [resolvedSelectedId, expandedItemIds]
    )

    return (
      <div className={cn("overflow-hidden relative", className)} ref={ref} {...props}>
        <TreeSelectionContext.Provider value={contextValue}>
          <TreeItem
            data={data}
            handleSelectChange={handleSelectChange}
            defaultLeafIcon={defaultLeafIcon}
            defaultNodeIcon={defaultNodeIcon}
            handleDragStart={handleDragStart}
            handleDrop={handleDrop}
            draggedItem={draggedItem}
            renderItem={renderItem}
            level={0}
          />
        </TreeSelectionContext.Provider>
      </div>
    )
  }
)
TreeList.displayName = "TreeList"

interface TreeItemProps {
  data: TreeDataItem[] | TreeDataItem
  handleSelectChange: (item: TreeDataItem | undefined) => void
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  handleDragStart?: (item: TreeDataItem) => void
  handleDrop?: (item: TreeDataItem) => void
  draggedItem: TreeDataItem | null
  renderItem?: (params: TreeRenderItemParams) => React.ReactNode
  level?: number
  className?: string
}

const TreeItem = React.forwardRef<HTMLDivElement, TreeItemProps>(
  (
    {
      className,
      data,
      handleSelectChange,
      defaultNodeIcon,
      defaultLeafIcon,
      handleDragStart,
      handleDrop,
      draggedItem,
      renderItem,
      level,
    },
    ref
  ) => {
    const { selectedItemId, expandedItemIds } = React.useContext(TreeSelectionContext)
    if (!(Array.isArray(data))) {
      data = [data]
    }
    return (
      <div ref={ref} role="tree" className={className}>
        <ul>
          {data.map((item) => (
            <li key={item.id}>
              {item.children ? (
                <TreeNode
                  item={item}
                  level={level ?? 0}
                  isSelected={selectedItemId === item.id}
                  shouldBeExpanded={expandedItemIds.includes(item.id)}
                  handleSelectChange={handleSelectChange}
                  defaultNodeIcon={defaultNodeIcon}
                  defaultLeafIcon={defaultLeafIcon}
                  handleDragStart={handleDragStart}
                  handleDrop={handleDrop}
                  draggedItem={draggedItem}
                  renderItem={renderItem}
                />
              ) : (
                <TreeLeaf
                  item={item}
                  level={level ?? 0}
                  isSelected={selectedItemId === item.id}
                  handleSelectChange={handleSelectChange}
                  defaultLeafIcon={defaultLeafIcon}
                  handleDragStart={handleDragStart}
                  handleDrop={handleDrop}
                  draggedItem={draggedItem}
                  renderItem={renderItem}
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    )
  }
)
TreeItem.displayName = "TreeItem"

const TreeNode = React.memo(({
  item,
  handleSelectChange,
  isSelected,
  shouldBeExpanded,
  defaultNodeIcon,
  defaultLeafIcon,
  handleDragStart,
  handleDrop,
  draggedItem,
  renderItem,
  level = 0,
}: {
  item: TreeDataItem
  handleSelectChange: (item: TreeDataItem | undefined) => void
  isSelected: boolean
  shouldBeExpanded: boolean
  defaultNodeIcon?: React.ComponentType<{ className?: string }>
  defaultLeafIcon?: React.ComponentType<{ className?: string }>
  handleDragStart?: (item: TreeDataItem) => void
  handleDrop?: (item: TreeDataItem) => void
  draggedItem: TreeDataItem | null
  renderItem?: (params: TreeRenderItemParams) => React.ReactNode
  level?: number
}) => {
  const [value, setValue] = useState(
    shouldBeExpanded ? [item.id] : []
  )

  // shouldBeExpanded가 true로 바뀌면 자동 open (선택 경로 자동 펼침).
  // 사용자가 수동으로 열어둔 노드는 닫지 않음(close 강제 없음).
  useEffect(() => {
    if (shouldBeExpanded) {
      setValue((prev) => (prev.includes(item.id) ? prev : [item.id]))
    }
  }, [shouldBeExpanded, item.id])
  const [isDragOver, setIsDragOver] = useState(false)
  const hasChildren = !!item.children?.length
  const isOpen = value.includes(item.id)

  const onDragStart = (e: React.DragEvent) => {
    if (!item.draggable) {
      e.preventDefault()
      return
    }
    e.dataTransfer.setData("text/plain", item.id)
    handleDragStart?.(item)
  }

  const onDragOver = (e: React.DragEvent) => {
    if (item.droppable !== false && draggedItem && draggedItem.id !== item.id) {
      e.preventDefault()
      setIsDragOver(true)
    }
  }

  const onDragLeave = () => {
    setIsDragOver(false)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    handleDrop?.(item)
  }

  return (
    <AccordionPrimitive.Root
      type="multiple"
      value={value}
      onValueChange={(s: string[]) => {
        // active(선택된) 노드만 토글 허용.
        // 비active 노드 클릭 → 선택만 걸고 아코디언은 현재 상태 유지.
        if (!isSelected) return
        setValue(s)
      }}
    >
      <AccordionPrimitive.Item value={item.id}>
        <AccordionTrigger
          level={level}
          hasChildren={hasChildren}
          isSelected={isSelected}
          className={cn(
            treeVariants(),
            isSelected && selectedTreeVariants(),
            isDragOver && dragOverVariants(),
            item.className
          )}
          onClick={() => {
            handleSelectChange(item)
            item.onClick?.()
          }}
          draggable={!!item.draggable}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          {renderItem ? (
            renderItem({
              item,
              level,
              isLeaf: false,
              isSelected,
              isOpen,
              hasChildren,
            })
          ) : (
            <>
              <TreeIcon
                item={item}
                isSelected={isSelected}
                isOpen={isOpen}
                default={defaultNodeIcon}
              />
              {/* <span className="text-body-1 text-gray-3">{item.name}</span> */}
              {item.name}
              <TreeActions isSelected={isSelected}>
                {item.actions}
              </TreeActions>
            </>
          )}
        </AccordionTrigger>
        <AccordionContent className={cn(isSelected && isOpen && "bg-muted")}>
          <TreeItem
            data={item.children ? item.children : item}
            handleSelectChange={handleSelectChange}
            defaultLeafIcon={defaultLeafIcon}
            defaultNodeIcon={defaultNodeIcon}
            handleDragStart={handleDragStart}
            handleDrop={handleDrop}
            draggedItem={draggedItem}
            renderItem={renderItem}
            level={level + 1}
          />
        </AccordionContent>
      </AccordionPrimitive.Item>
    </AccordionPrimitive.Root>
  )
})
TreeNode.displayName = "TreeNode"

const TreeLeaf = React.memo(
  React.forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement> & {
      item: TreeDataItem
      level: number
      isSelected: boolean
      handleSelectChange: (item: TreeDataItem | undefined) => void
      defaultLeafIcon?: React.ComponentType<{ className?: string }>
      handleDragStart?: (item: TreeDataItem) => void
      handleDrop?: (item: TreeDataItem) => void
      draggedItem: TreeDataItem | null
      renderItem?: (params: TreeRenderItemParams) => React.ReactNode
    }
  >(
    (
      {
        className,
        item,
        level,
        isSelected,
        handleSelectChange,
        defaultLeafIcon,
        handleDragStart,
        handleDrop,
        draggedItem,
        renderItem,
        ...props
      },
      ref
    ) => {
    const [isDragOver, setIsDragOver] = useState(false)

    const onDragStart = (e: React.DragEvent) => {
      if (!item.draggable || item.disabled) {
        e.preventDefault()
        return
      }
      e.dataTransfer.setData("text/plain", item.id)
      handleDragStart?.(item)
    }

    const onDragOver = (e: React.DragEvent) => {
      if (item.droppable !== false && !item.disabled && draggedItem && draggedItem.id !== item.id) {
        e.preventDefault()
        setIsDragOver(true)
      }
    }

    const onDragLeave = () => {
      setIsDragOver(false)
    }

    const onDrop = (e: React.DragEvent) => {
      if (item.disabled) return
      e.preventDefault()
      setIsDragOver(false)
      handleDrop?.(item)
    }

    return (
      <div
        ref={ref}
        className={cn(
          "pt-4 pb-4 pr-14 flex text-left items-center cursor-pointer",
          treeVariants(),
          className,
          isSelected ? selectedTreeVariants() : "hover:bg-primary-10",
          isDragOver && dragOverVariants(),
          item.disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          item.className
        )}
        style={{ paddingLeft: `${(level * 28)+56}px` }}
        onClick={() => {
          if (item.disabled) return
          handleSelectChange(item)
          item.onClick?.()
        }}
        draggable={!!item.draggable && !item.disabled}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        {...props}
      >
        {renderItem ? (
          <>
            <div className="h-0 w-0 shrink-0" />
            {renderItem({
              item,
              level,
              isLeaf: true,
              isSelected,
              hasChildren: false,
            })}
          </>
        ) : (
          <>
            <TreeIcon
              item={item}
              isSelected={isSelected}
              default={defaultLeafIcon}
            />
            <span className="text-body-1 text-gray-3">{item.name}</span>
            <TreeActions isSelected={isSelected && !item.disabled}>
              {item.actions}
            </TreeActions>
          </>
        )}
      </div>
    )
  }
  )
)
TreeLeaf.displayName = "TreeLeaf"

const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger> & { level?: number; hasChildren?: boolean; isSelected?: boolean }
>(({ className, children, level = 0, hasChildren = false, isSelected = false, ...props }, ref) => {
  const paddingLeft = (!hasChildren) ? 56 : (level * 28) + 24

  return (
    <AccordionPrimitive.Header>
      <AccordionPrimitive.Trigger
        ref={ref}
        className={cn(
          "pt-4 pb-4 pr-14 flex flex-1 gap-4 w-full items-center transition-all [&[data-state=open]>img:first-of-type]:rotate-180",
          isSelected ? "bg-primary-80" : "hover:bg-primary-10",
          className
        )}
        style={{ paddingLeft: `${paddingLeft}px` }}
        {...props}
      >
        <img src="/images/common/icon_nav_arrow_down.svg" alt="arrow" className="w-4 h-4 transition-transform duration-200" />
        {children}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
})
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName || "AccordionTrigger"

const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className={cn(
      "overflow-hidden transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down [&[data-state=open]]:bg-muted",
      className
    )}
    {...props}
  >
    <div className="pb-0 pt-0">{children}</div>
  </AccordionPrimitive.Content>
))
AccordionContent.displayName = AccordionPrimitive.Content.displayName || "AccordionContent"

const TreeIcon = ({
  item,
  isOpen,
  isSelected,
  default: defaultIcon
}: {
  item: TreeDataItem
  isOpen?: boolean
  isSelected?: boolean
  default?: React.ComponentType<{ className?: string }>
}) => {
  let Icon: React.ComponentType<{ className?: string }> | undefined = defaultIcon
  if (isSelected && item.selectedIcon) {
    Icon = item.selectedIcon
  } else if (isOpen && item.openIcon) {
    Icon = item.openIcon
  } else if (item.icon) {
    Icon = item.icon
  }
  return Icon ? <Icon className="h-1 w-1 shrink-0 mr-0.5" /> : null
}
TreeIcon.displayName = "TreeIcon"

const TreeActions = ({
  children,
  isSelected
}: {
  children: React.ReactNode
  isSelected: boolean
}) => {
  return (
    <div
      className={cn(
        isSelected ? "block" : "hidden",
        "absolute right-[3px] group-hover:block"
      )}
    >
      {children}
    </div>
  )
}
TreeActions.displayName = "TreeActions"
