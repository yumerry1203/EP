import { View } from 'react-native'

import { SkeletonFillList, SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 일정상세(APP_HOME_0201) · 교통 배차(APP_TODAY_0102) 공용 타임라인 스켈레톤.
 *
 * 두 화면은 동일 레이아웃: 헤더 · 월+날짜슬라이더 · 구분선 · 취소일정 토글 + 지난일정 링크 ·
 * 번호+세로연결선 타임라인 카드(시간·제목·정보 4행·버튼). 스켈레톤은 회색 박스라 공용.
 */
const ITEM_HEIGHT = 260

const LabelRowSkeleton = ({ valueWidth }: { valueWidth: number }) => (
  <View className="flex-row items-center justify-between">
    <SkeletonRect width={64} height={28} className="rounded-md" />
    <SkeletonRect width={valueWidth} height={28} className="rounded-md" />
  </View>
)
LabelRowSkeleton.displayName = 'LabelRowSkeleton'

/** 타임라인 카드: 좌측 Num(32 + 연결선) + 우측(시간·제목·4행·버튼) */
const TimelineItemSkeleton = () => (
  <View className="flex-row gap-3">
    <View className="items-center" style={{ width: 32 }}>
      <SkeletonRect width={32} height={32} className="rounded-md" />
      <View className="flex-1 bg-disabled" style={{ width: 2, marginTop: 12 }} />
    </View>

    <View className="flex-1">
      <SkeletonRect width={120} height={28} className="rounded-md" />
      <View className="mt-3">
        <SkeletonRect width={100} height={28} className="rounded-md" />
        <View className="mt-3 gap-1">
          <LabelRowSkeleton valueWidth={150} />
          <LabelRowSkeleton valueWidth={120} />
          <LabelRowSkeleton valueWidth={70} />
          <LabelRowSkeleton valueWidth={90} />
        </View>
        <SkeletonRect width="100%" height={40} className="mt-4 rounded-lg" />
      </View>
    </View>
  </View>
)
TimelineItemSkeleton.displayName = 'TimelineItemSkeleton'

export const ScheduleTimelineSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      {/* 월 라벨 + 날짜 슬라이더 */}
      <View className="px-6 pt-6 gap-3">
        <SkeletonRect width={99} height={28} className="rounded-md" />
        <View className="flex-row gap-3">
          {['d1', 'd2', 'd3', 'd4'].map((key) => (
            <SkeletonRect key={key} width={80} height={80} className="rounded-md" />
          ))}
        </View>
      </View>

      {/* 구분선 — 풀폭 h-9 */}
      <View className="bg-disabled mt-8" style={{ height: 9 }} />

      {/* 취소일정 토글 + 지난일정 링크 + 타임라인 */}
      <View className="flex-1 px-6 pt-8">
        <SkeletonRect width="100%" height={48} className="rounded-lg" />
        <SkeletonRect width={92} height={20} className="mt-8 rounded-md" />

        <SkeletonFillList
          className="mt-6"
          itemHeight={ITEM_HEIGHT}
          gap={32}
          renderItem={(key) => <TimelineItemSkeleton key={key} />}
        />
      </View>
    </View>
  )
}

ScheduleTimelineSkeleton.displayName = 'ScheduleTimelineSkeleton'
