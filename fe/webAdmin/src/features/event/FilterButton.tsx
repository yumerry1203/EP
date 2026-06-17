import * as React from 'react'

import type { TreeDataItem } from '@/shared/components/tree-list'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

import { countFilterActive } from './countFilterActive'
import { FilterModal } from './FilterModal'
import type { MemberListFilterValues } from './participantFilter'
export interface FilterButtonProps
  extends Omit<
    React.ComponentPropsWithoutRef<'button'>,
    'type' | 'variant' | 'size' | 'value'
  > {
  /** 현재 적용된 필터값 */
  value: MemberListFilterValues

  /** 검색 클릭 시 적용 */
  onApply: (next: MemberListFilterValues) => void

  orgnzTreeData?: TreeDataItem[]
}

export const FilterButton = React.forwardRef<HTMLButtonElement, FilterButtonProps>(
  (
    {
      value,
      onApply,
      orgnzTreeData,
      onClick,
      ...rest
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false)

    const activeCount = countFilterActive(value)
    const isActive = activeCount > 0

    const buttonLabel = isActive
      ? `필터 ${activeCount}`
      : '필터'

    const iconSrc = `/images/icons/icon_filter${isActive ? '_on' : ''}.svg`

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e)
      setOpen(true)
    }

    return (
      <>
        <Button
          {...rest}
          ref={ref}
          onClick={handleClick}
          className={cn(
            'inline-flex h-10 shrink-0 items-center gap-2 rounded border px-4 text-body-5 font-medium transition-colors',
            isActive
              ? 'border-primary-100 bg-primary-10 font-semibold text-primary-100'
              : 'border-border bg-background text-foreground',
          )}
        >
          <img src={iconSrc} alt="" />
          <span>{buttonLabel}</span>
        </Button>

        <FilterModal
          open={open}
          onOpenChange={setOpen}
          value={value}
          onApply={onApply}
          orgnzTreeData={orgnzTreeData}
          onClose={() => setOpen(false)}
        />
      </>
    )
  },
)

FilterButton.displayName = 'FilterButton'