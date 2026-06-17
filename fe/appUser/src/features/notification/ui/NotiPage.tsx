import IconNavArrowDown from '@assets/images/common/icon_nav_arrow_down.svg'
import IconNotiEmpty from '@assets/images/icons/icon_noti_empty.svg'
import React, { useCallback, useMemo } from 'react'
import { Pressable, View } from 'react-native'

import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { AppList } from '@/shared/components/app-list'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Radio } from '@/shared/ui/radio'
import { Text } from '@/shared/ui/text'

import { parseNotiMessage } from '../noti.utils'
import { getNotiMeta } from '../notiTypeMeta'
import type { NotiItem } from '../types'
import { useNotiPage } from '../useNotiPage'
import { NotiPageSkeleton } from './NotiPageSkeleton'

// ---------------------------------------------------------------------------
// NotiCard
// ---------------------------------------------------------------------------

const NotiCard = ({
  noti,
  onDetailClick,
}: {
  noti: NotiItem
  onDetailClick: (id: string) => void
}) => {
  const meta = getNotiMeta(noti.notificationType)
  const segments = parseNotiMessage(noti.content)

  return (
    <View>
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <View className="h-7 w-7 items-center justify-center rounded-full bg-primary-10">
            <meta.IconComponent width={16} height={16} />
          </View>
          <Text variant="m-7" className="text-primary">
            {meta.label}
          </Text>
        </View>
        <Text variant="m-12" className="text-gray-2">
          {noti.date}
        </Text>
      </View>

      <Text variant="m-7" className="mb-1 text-gray-2">
        {noti.title}
      </Text>

      <Text variant="m-5" className="mb-6">
        {segments.map((seg, i) =>
          seg.highlight ? (
            <Text key={`hl-${i}-${seg.text}`} variant="m-4" className="text-danger">
              {seg.text}
            </Text>
          ) : (
            <Text key={`txt-${i}-${seg.text}`} variant="m-5">
              {seg.text}
            </Text>
          )
        )}
      </Text>

      <Button
        variant="common"
        size="default"
        className="w-full"
        onPress={() => onDetailClick(noti.id)}
      >
        자세히 보기
      </Button>
    </View>
  )
}

NotiCard.displayName = 'NotiCard'

// ---------------------------------------------------------------------------
// NotiPage
// ---------------------------------------------------------------------------

export const NotiPage = () => {
  const {
    isLoading,
    filter,
    filterOptions,
    notifications,
    isFilterOpen,
    pendingFilter,
    setIsFilterOpen,
    handleFilterButtonClick,
    handlePendingFilterChange,
    handleFilterConfirm,
    handleDetailClick,
  } = useNotiPage()

  /** 옵션 1개만(전체)이면 높이를 내용에 맞추고, 2개부터는 고정 높이 + 목록 스크롤 */
  const eventFilterSheetCompact = filterOptions.length < 3

  const { sw } = useDesignScale()

  const ItemSeparator = useMemo(() => {
    const Separator = () => (
      <View className="border-b border-input" style={{ marginVertical: sw(40) }} />
    )
    Separator.displayName = 'NotiPageItemSeparator'
    return Separator
  }, [sw])

  const renderItem = useCallback(
    ({ item }: { item: NotiItem }) => <NotiCard noti={item} onDetailClick={handleDetailClick} />,
    [handleDetailClick]
  )

  if (isLoading) {
    return <NotiPageSkeleton />
  }

  const currentFilterLabel = filterOptions.find((o) => o.value === filter)?.label ?? '전체 행사'

  return (
    <View className="flex-1 bg-background">
      <View className="px-6 pb-0 pt-6">
        <Pressable
          onPress={handleFilterButtonClick}
          className="h-14 flex-row items-center justify-between rounded-lg border border-input bg-background px-6"
          accessibilityLabel="행사 필터 선택"
          accessibilityRole="button"
        >
          <Text variant="m-6" className="text-gray-1">
            {currentFilterLabel}
          </Text>
          <IconNavArrowDown width={16} height={16} />
        </Pressable>
      </View>

      {/* 알림 목록 - 디자인: 좌우 24px. app px-24=24px, moggoji px-6=24px */}
      <AppList
        className="flex-1"
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={ItemSeparator}
        skeletonItemHeight={72}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 60 }}
        emptyComponent={
          <View className="items-center justify-center gap-6 py-6">
            <IconNotiEmpty width={72} height={72} />
            <Text variant="m-8" className="text-gray-2">
              새로운 소식이 없습니다.
            </Text>
          </View>
        }
        ListFooterComponent={
          notifications.length > 0 ? (
            <View className="items-center" style={{ paddingTop: sw(60) }}>
              <Text variant="m-11" className="text-gray-1">
                최근 30일 이내 알림만 확인할 수 있어요.
              </Text>
            </View>
          ) : null
        }
      />

      {/* 행사 필터 바텀 시트 */}
      <AppBottomSheet
        title="행사 목록"
        open={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        confirmText="확인"
        onConfirm={handleFilterConfirm}
        dynamicSizing={eventFilterSheetCompact}
        snapPoints={eventFilterSheetCompact ? undefined : ['35%']}
      >
        <View className="px-6 pb-6">
          <Radio items={filterOptions} value={pendingFilter} onChange={handlePendingFilterChange} />
        </View>
      </AppBottomSheet>
    </View>
  )
}

NotiPage.displayName = 'NotiPage'
