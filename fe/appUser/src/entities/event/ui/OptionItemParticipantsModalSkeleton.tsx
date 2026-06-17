import { View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { SkeletonFillList, SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 인원 정보 팝업 스켈레톤 — Figma APP_HOME_02010101_P1 (node 14256-10157) 정본
 *
 * 전체 #f6f8f9(bg-disabled). 헤더(X 닫기 + "인원 정보")는 모달이 그대로 렌더한다.
 *   Title(gap-8): 배지 80×30 + 옵션명 2줄(풀폭 30) [rounded-8]
 *   구분선: 풀폭 h-9
 *   01(gap-24 위): 카운트 80×30 + 80×30 (justify-between)
 *   02(gap-15): 참가자 바 풀폭 h-48 rounded-12(lg) — 화면 끝까지 채움
 */
export const OptionItemParticipantsModalSkeleton = () => {
  const { sw } = useDesignScale()
  return (
    <View className="flex-1 bg-background">
      {/* 옵션 배지 + 옵션명 2줄 */}
      <View className="gap-2 px-6 pt-6">
        <SkeletonRect width={80} height={30} className="rounded-md" />
        <SkeletonRect width="100%" height={30} className="rounded-md" />
        <SkeletonRect width="100%" height={30} className="rounded-md" />
      </View>

      {/* 구분선 — 풀폭 #f6f8f9 h-9 */}
      <SkeletonRect width="100%" height={9} className="mt-8 rounded-none" />

      {/* 참가자 카운트 + 목록 */}
      <View className="flex-1 px-6 pt-8">
        <View className="flex-row items-center justify-between">
          <SkeletonRect width={80} height={30} className="rounded-md" />
          <SkeletonRect width={80} height={30} className="rounded-md" />
        </View>

        {/* 참가자 바 — 화면 끝까지 채움 */}
        <SkeletonFillList
          className="mt-6"
          itemHeight={sw(72)}
          gap={15}
          renderItem={(key) => (
            <SkeletonRect key={key} width="100%" height={sw(72)} className="rounded-lg" />
          )}
        />
      </View>
    </View>
  )
}

OptionItemParticipantsModalSkeleton.displayName = 'OptionItemParticipantsModalSkeleton'
