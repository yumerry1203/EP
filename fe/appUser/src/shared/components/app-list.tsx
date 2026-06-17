import type { FlashListProps, ListRenderItem } from '@shopify/flash-list'
import { FlashList } from '@shopify/flash-list'
import * as React from 'react'
import { View } from 'react-native'

import { SkeletonRect } from '@/shared/ui/skeleton'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
interface AppListProps<T> extends Omit<FlashListProps<T>, 'renderItem' | 'ref'> {
  renderItem: ListRenderItem<T>
  /** true 시 스켈레톤 표시 */
  isLoading?: boolean
  /** 데이터 없을 때 표시할 컴포넌트 */
  emptyComponent?: React.ReactNode
  /**
   * 로딩 스켈레톤 아이템 높이(dp).
   * FlashList v2에서는 리스트 성능에 영향 없음 — 스켈레톤 높이 힌트 전용.
   */
  skeletonItemHeight?: number
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
const AppListInner = <T,>({
  isLoading,
  emptyComponent,
  skeletonItemHeight,
  ListEmptyComponent,
  ...rest
}: AppListProps<T>) => {
  if (isLoading) {
    const skeletonHeight = skeletonItemHeight ?? 60
    return (
      <View className="p-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonRect key={`skeleton-${i}`} height={skeletonHeight} />
        ))}
      </View>
    )
  }

  const empty =
    emptyComponent !== undefined
      ? () => <>{emptyComponent}</>
      : ListEmptyComponent

  return (
    <FlashList
      ListEmptyComponent={empty as FlashListProps<T>['ListEmptyComponent']}
      {...rest}
    />
  )
}

// forwardRef 없이 제네릭 컴포넌트로 export
export const AppList = AppListInner as <T>(props: AppListProps<T>) => React.ReactElement | null
;(AppList as { displayName?: string }).displayName = 'AppList'
