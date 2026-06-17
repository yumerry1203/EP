import { View } from 'react-native'

import { shadows } from '@/shared/config/theme'
import { SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 지도 + BottomSheet 페이지 공통 스켈레톤 — Figma APP_HOME_020102_P 정본
 *
 * 전체 #f6f8f9(bg-disabled), rounded-8(md). 헤더는 페이지(DetailHeader)가 그대로 렌더한다.
 *   ① 지도 placeholder (회색 전면)
 *   ② BottomSheet: 핸들 · Tag 56 / number 32 + 제목 / 본문 2줄 / 길찾기 버튼 48
 */
export const MapBottomSheetSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      {/* 지도 placeholder — 전면, 위에 BottomSheet absolute */}
      <View className="absolute inset-0 bg-disabled" />

      {/* BottomSheet — 시안: 테두리 없이 상향 그림자 */}
      <View className="absolute bottom-0 left-0 right-0 rounded-t-xl bg-background" style={shadows.tabBar}>
        {/* 핸들바 */}
        <View className="items-center pt-2 pb-4">
          <View className="h-1 rounded-full bg-input" style={{ width: 57 }} />
        </View>

        <View className="px-6 pb-6 gap-4">
          {/* Con (gap-12) */}
          <View className="gap-3">
            {/* Top: Tag + (number + 제목) */}
            <View className="gap-3">
              <SkeletonRect width={56} height={28} className="rounded-md" />
              <View className="flex-row items-start gap-3">
                <SkeletonRect width={32} height={32} className="rounded-md" />
                <View className="flex-1">
                  <SkeletonRect width="100%" height={32} className="rounded-md" />
                </View>
              </View>
            </View>
            {/* Mid: 본문 2줄 (gap-4) */}
            <View className="gap-1">
              <SkeletonRect width="100%" height={28} className="rounded-md" />
              <SkeletonRect width="100%" height={28} className="rounded-md" />
            </View>
          </View>

          {/* 길찾기 버튼 */}
          <SkeletonRect width="100%" height={48} className="rounded-lg" />
        </View>
      </View>
    </View>
  )
}

MapBottomSheetSkeleton.displayName = 'MapBottomSheetSkeleton'
