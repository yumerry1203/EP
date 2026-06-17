import { ScrollView, View } from 'react-native'

import { SkeletonFillList, SkeletonRect } from '@/shared/ui/skeleton'

/**
 * 조직 카드 스켈레톤 — Figma MY_0103_P (node 14256-10853) 정본
 *
 * 카드: bg #f6f8f9(bg-disabled) · rounded-16(xl) · px-24 py-20 · gap-24 · 보더 없음
 * 내부 바: bg #eaecf0(bg-chrome-divider) · rounded-8(md)
 *   ① 태그 56×28 + 태그 56×28 (justify-between)  ② 제목 풀폭 28  (gap-8)
 *   ③ 버튼 풀폭 40 (Top 그룹과 gap-24)
 */
const OrgCardSkeleton = () => (
  <View className="rounded-xl bg-disabled px-6 py-5 gap-6">
    <View className="gap-2">
      <View className="flex-row items-start justify-between">
        <SkeletonRect width={56} height={28} className="rounded-md bg-chrome-divider" />
        <SkeletonRect width={56} height={28} className="rounded-md bg-chrome-divider" />
      </View>
      <SkeletonRect width="100%" height={28} className="rounded-md bg-chrome-divider" />
    </View>
    <SkeletonRect width="100%" height={40} className="rounded-md bg-chrome-divider" />
  </View>
)
OrgCardSkeleton.displayName = 'OrgCardSkeleton'

/** 카드 1개 높이 = py-20(40) + Top(28+8+28=64) + gap-24 + 버튼 40 = 168 */
const CARD_HEIGHT = 168

/**
 * 조직 변경 페이지 스켈레톤 — Figma MY_0103_P 정본
 *
 * 헤더는 라우트(DetailHeader)가 그대로 렌더하므로 본문만 스켈레톤화한다.
 * 안내문구: #f6f8f9 풀폭 30 · 카드 리스트는 화면 끝까지 채움(gap-16)
 */
export const OrgChangePageSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: 40,
          gap: 24,
          width: '100%',
          maxWidth: 440,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* 안내문구 */}
        <SkeletonRect width="100%" height={30} className="rounded-md" />

        {/* 조직 카드 — 화면 끝까지 채움 */}
        <SkeletonFillList
          itemHeight={CARD_HEIGHT}
          gap={16}
          renderItem={(key) => <OrgCardSkeleton key={key} />}
        />
      </ScrollView>
    </View>
  )
}

OrgChangePageSkeleton.displayName = 'OrgChangePageSkeleton'
