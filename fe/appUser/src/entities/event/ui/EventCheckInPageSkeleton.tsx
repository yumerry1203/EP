import { View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { SkeletonFillList, SkeletonRect } from '@/shared/ui/skeleton'

/** 일정 정보 라벨/값 행  */
const LabelValueSkeleton = ({ valueWidth }: { valueWidth: number }) => (
  <View className="flex-row items-center justify-between">
    <SkeletonRect width={48} height={24} className="rounded-sm" />
    <SkeletonRect width={valueWidth} height={24} className="rounded-sm" />
  </View>
)
LabelValueSkeleton.displayName = 'LabelValueSkeleton'

/** 참가자 행 */
const ParticipantRowSkeleton = () => {
  const { sw } = useDesignScale()
  return (
    <View className="px-6">
      <View
        style={{ height: sw(72) }}
        className="flex-row items-center justify-between rounded-lg border border-input px-6"
      >
        <SkeletonRect width={120} height={28} className="rounded-sm" />
        <SkeletonRect width={44} height={24} className="rounded-full" />
      </View>
    </View>
  )
}
ParticipantRowSkeleton.displayName = 'ParticipantRowSkeleton'

/**
 * 인원 체크 페이지 스켈레톤 — X 닫기 헤더 아래 본문(일정 정보 · 체크인 카운트 · 참가자 목록)
 *
 * AppList 의 isLoading 은 ListHeaderComponent(일정 정보·체크인 카운트·토글)를
 * 렌더하지 않으므로, 헤더 레이아웃 유지를 위해 전용 스켈레톤으로 교체한다.
 */
export const EventCheckInPageSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      {/* 일정 정보 */}
      <View className="gap-4 px-6 pb-6 pt-2">
        <SkeletonRect width={56} height={28} className="rounded-md" />
        <SkeletonRect width={208} height={32} className="rounded-sm" />
        <View className="gap-1">
          <LabelValueSkeleton valueWidth={140} />
          <LabelValueSkeleton valueWidth={180} />
        </View>
      </View>

      {/* 회색 구분선 */}
      <View className="h-2 bg-disabled" />

      {/* 체크인 카운트 + 대기자만 보기 토글 */}
      <View className="gap-4 px-6 pt-6">
        <View className="flex-row items-center justify-between">
          <SkeletonRect width={56} height={28} className="rounded-sm" />
          <SkeletonRect width={72} height={28} className="rounded-sm" />
        </View>
        <SkeletonRect width="100%" height={52} className="rounded-md" />
      </View>

      <View className="h-4" />

      {/* 참가자 카드 목록 — 화면 끝까지 채움 */}
      <SkeletonFillList
        itemHeight={60}
        gap={12}
        renderItem={(key) => <ParticipantRowSkeleton key={key} />}
      />
    </View>
  )
}

EventCheckInPageSkeleton.displayName = 'EventCheckInPageSkeleton'
