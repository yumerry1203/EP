import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import * as React from 'react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
export interface SortableItem {
  id: string
  value: string
  /** 고정 항목 여부 (삭제·드래그 불가, 입력 readOnly) */
  fixed?: boolean
  /** false면 삭제 버튼만 숨김. 드래그·입력은 일반 항목과 동일 */
  removable?: boolean
  /** 표시 순서 (1 = 최상위). 저장 시 인덱스 기반으로 갱신 */
  order?: number
  /** 옵션 일정 번호 등 — 드래그로 순서가 바뀌어도 배지에 유지 */
  optionRank?: number
}

export interface SortableListProps {
  /**
   * 리스트 아이템들
   */
  items: SortableItem[]
  /**
   * 아이템 변경 시 호출되는 콜백
   */
  onChange: (items: SortableItem[]) => void
  /**
   * Input placeholder
   */
  placeholder?: string
  /**
   * 비활성화 여부
   */
  disabled?: boolean
  /**
   * 커스텀 클래스명
   */
  className?: string
  /**
   * Input 크기
   */
  size?: "default" | "sm"
  /**
   * fixed 항목(예: 직급 없음) Input에 적용할 className.
   * readOnly Input 기본 bg-muted를 특정 페이지에서만 제거하려면 "bg-background" 등 전달.
   */
  fixedItemInputClassName?: string
  /**
   * 행 전체 커스텀. 지정 시 기본 Input·삭제 UI 대신 사용. `dragHandle`을 행 안 원하는 위치에 배치.
   */
  renderItem?: (args: {
    item: SortableItem
    index: number
    dragHandle: React.ReactNode
  }) => React.ReactNode
  /** true면 드래그 핸들 아이콘을 `icon_hamberger_black.svg` 사용 */
  colorBlack?: boolean
  /** 각 행 Input `maxLength` (미지정 시 제한 없음) */
  inputMaxLength?: number
}

interface SortableRowProps {
  item: SortableItem
  index: number
  onValueChange: (id: string, value: string) => void
  onDelete: (id: string) => void
  placeholder?: string
  disabled?: boolean
  showDelete?: boolean
  /** false면 Input 우측 X(클리어) 버튼 비표시 */
  inputClearable?: boolean
  size?: "default" | "sm"
  fixedItemInputClassName?: string
  renderItem?: SortableListProps['renderItem']
  colorBlack?: boolean
  inputMaxLength?: number
}

const SortableRow = ({
  item,
  index,
  onValueChange,
  onDelete,
  placeholder,
  disabled,
  showDelete = true,
  inputClearable = true,
  size = "default",
  fixedItemInputClassName,
  renderItem,
  colorBlack = false,
  inputMaxLength,
}: SortableRowProps) => {
  const { id, value, fixed: isFixed = false } = item
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: isFixed })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const dragHandle = (
    <button
      type="button"
      {...(isFixed ? {} : { ...attributes, ...listeners })}
      disabled={disabled || isFixed}
      className={cn(
        'flex h-10 w-6 shrink-0 items-center justify-center cursor-grab text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing',
        (disabled || isFixed) && 'cursor-not-allowed opacity-50'
      )}
      aria-label="드래그 핸들. 스페이스로 잡고 화살표로 순서 변경"
    >
      <img
        src={
          colorBlack
            ? '/images/common/icon_hamberger_black.svg'
            : '/images/common/icon_hamberger.svg'
        }
        alt=""
        className="h-6 w-6"
      />
    </button>
  )

  if (renderItem) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn('w-full', isDragging && 'z-10 opacity-50 shadow-lg')}
      >
        {renderItem({ item, index, dragHandle })}
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-4',
        isDragging && 'z-10 opacity-50 shadow-lg',
      )}
    >
      {dragHandle}

      {/* Input: fixed 항목은 readonly (disabled 스타일 없음), 일반은 편집 가능 */}
      <div className="flex-1">
        <Input
          size={size}
          value={value}
          onChange={(e) => onValueChange(id, e.target.value)}
          placeholder={placeholder}
          maxLength={inputMaxLength}
          disabled={disabled && !isFixed}
          readOnly={isFixed}
          clearable={inputClearable}
          className={cn(
            isFixed ? fixedItemInputClassName : undefined,
            !showDelete && 'w-[calc(100%-40px)]',
          )}
        />
      </div>

      {/* 삭제 버튼: 부모 showDelete 로 제어 (fixed·removable 등) */}
      {showDelete ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(id)}
          disabled={disabled}
          className="h-6 w-6 p-0"
          aria-label="Delete"
        >
          <img
            src="/images/common/icon_trash.svg"
            alt="Delete"
            className="h-6 w-6"
          />
        </Button>
      ) : null}
    </div>
  )
}

export const SortableList = React.forwardRef<HTMLDivElement, SortableListProps>(({
  items,
  onChange,
  placeholder = '값을 입력하세요',
  disabled = false,
  className,
  size = "default",
  fixedItemInputClassName,
  renderItem,
  colorBlack = false,
  inputMaxLength,
}, ref) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((x) => x.id === active.id)
    const newIndex = items.findIndex((x) => x.id === over.id)

    // fixed 항목 위치로는 이동 불가 (예: "직급 없음"은 항상 맨 아래 유지)
    if (items[newIndex]?.fixed) return

    onChange(arrayMove(items, oldIndex, newIndex))
  }

  const handleValueChange = (id: string, value: string) => {
    onChange(items.map((item) => (item.id === id ? { ...item, value } : item)))
  }

  const handleDelete = (id: string) => {
    onChange(items.filter((item) => item.id !== id))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={items.map((i) => i.id)}
        strategy={verticalListSortingStrategy}
      >
        <div ref={ref} className={cn('flex flex-col',  size==="sm" ? 'gap-3' : 'gap-2', className)}>
          {items.map((item, index) => (
            <SortableRow
              key={item.id}
              item={item}
              index={index}
              onValueChange={handleValueChange}
              onDelete={handleDelete}
              placeholder={placeholder}
              disabled={disabled}
              showDelete={
                !renderItem &&
                items.length > 1 &&
                !item.fixed &&
                item.removable !== false
              }
              inputClearable={item.removable !== false}
              size={size}
              fixedItemInputClassName={item.fixed ? fixedItemInputClassName : undefined}
              renderItem={renderItem}
              colorBlack={colorBlack}
              inputMaxLength={inputMaxLength}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
})

SortableList.displayName = 'SortableList'
