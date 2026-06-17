import { View } from 'react-native'

import { SkeletonFillList, SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 알림 페이지 스켈레톤 — Figma APP_NOTI_01_P (node 6897-19906) 정본
 *
 * 전체 #f6f8f9(bg-disabled), rounded-8(md). (탭 화면이라 헤더는 제목만, 아이콘 없음)
 *   카드(list1): 아이콘 28 + 라벨 60 / 날짜 111 (gap-16) ·
 *                제목 161 + 본문 3줄(풀폭) (gap-8) ·
 *                버튼 풀폭 40 rounded-12(lg) (그룹과 gap-24)
 *   필터(Select): 풀폭 56 rounded-12(lg)
 */
const NOTI_CARD_HEIGHT = 244

const NotiCardSkeleton = () => (
  <View className="gap-6">
    <View className="gap-4">
      {/* 유형 아이콘 + 라벨 / 날짜 */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2">
          <SkeletonRect width={28} height={28} className="rounded-md" />
          <SkeletonRect width={60} height={28} className="rounded-md" />
        </View>
        <SkeletonRect width={111} height={28} className="rounded-md" />
      </View>
      {/* 제목 + 본문 3줄 */}
      <View className="gap-2">
        <SkeletonRect width={161} height={28} className="rounded-md" />
        <SkeletonRect width="100%" height={28} className="rounded-md" />
        <SkeletonRect width="100%" height={28} className="rounded-md" />
        <SkeletonRect width="100%" height={28} className="rounded-md" />
      </View>
    </View>
    {/* 자세히 보기 버튼 */}
    <SkeletonRect width="100%" height={40} className="rounded-lg" />
  </View>
)
NotiCardSkeleton.displayName = 'NotiCardSkeleton'

export const NotiPageSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      {/* 필터 */}
      <View className="px-6 pt-6">
        <SkeletonRect width="100%" height={56} className="rounded-lg" />
      </View>

      {/* 알림 카드 — 화면 끝까지 채움 */}
      <SkeletonFillList
        className="px-6 pt-6"
        itemHeight={NOTI_CARD_HEIGHT}
        gap={40}
        renderItem={(key) => <NotiCardSkeleton key={key} />}
      />
    </View>
  )
}

NotiPageSkeleton.displayName = 'NotiPageSkeleton'
