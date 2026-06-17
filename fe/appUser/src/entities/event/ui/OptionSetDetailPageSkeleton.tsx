import { View } from 'react-native'

import { SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 옵션일정 보기 페이지 스켈레톤 — Figma APP_HOME_0205_P (node 6894-4504) 정본
 *
 * 채움 카드(bg-disabled #f6f8f9) + 바(bg-chrome-divider #eaecf0, rounded-md).
 *   제목 2줄 · 토글 · 카드1(태그+제목 / 3줄 / 버튼 2열+1) · 카드2(태그+(태그+제목) / 2줄)
 */

/** 옵션 카드1 — 태그+제목 / 본문 3줄 / 버튼(2열 + 1) */
const OptionCard1Skeleton = () => (
  <View className="w-full rounded-xl bg-disabled p-5 gap-6">
    <View className="gap-3">
      <View className="gap-2">
        <SkeletonRect width={56} height={28} className="rounded-md bg-chrome-divider" />
        <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
      </View>
      <View className="gap-2">
        <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
        <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
        <SkeletonRect width="60%" height={28} className="rounded-md bg-chrome-divider" />
      </View>
    </View>
    <View className="gap-2">
      <View className="flex-row gap-2">
        <View className="flex-1">
          <SkeletonRect width="100%" height={40} className="rounded-lg bg-chrome-divider" />
        </View>
        <View className="flex-1">
          <SkeletonRect width="100%" height={40} className="rounded-lg bg-chrome-divider" />
        </View>
      </View>
      <SkeletonRect width="100%" height={40} className="rounded-lg bg-chrome-divider" />
    </View>
  </View>
)
OptionCard1Skeleton.displayName = 'OptionCard1Skeleton'

/** 옵션 카드2 — 태그 + (태그+제목) / 본문 2줄 (버튼 없음) */
const OptionCard2Skeleton = () => (
  <View className="w-full rounded-card bg-disabled p-5">
    <View className="gap-3">
      <View className="gap-2">
        <SkeletonRect width={56} height={28} className="rounded-md bg-chrome-divider" />
        <View className="flex-row gap-2">
          <SkeletonRect width={53} height={28} className="rounded-md bg-chrome-divider" />
          <View className="flex-1">
            <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
          </View>
        </View>
      </View>
      <View className="gap-2">
        <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
        <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
      </View>
    </View>
  </View>
)
OptionCard2Skeleton.displayName = 'OptionCard2Skeleton'

export const OptionSetDetailPageSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      <View className="px-6 pt-6 gap-10">
        {/* 제목 2줄 */}
        <View className="gap-2">
          <SkeletonRect width="100%" height={30} className="rounded-md" />
          <SkeletonRect width="100%" height={30} className="rounded-md" />
        </View>

        {/* 토글 + 옵션 카드 */}
        <View className="gap-5">
          <SkeletonRect width="100%" height={44} className="rounded-lg" />
          <View className="gap-4">
            <OptionCard1Skeleton />
            <OptionCard2Skeleton />
          </View>
        </View>
      </View>
    </View>
  )
}

OptionSetDetailPageSkeleton.displayName = 'OptionSetDetailPageSkeleton'
