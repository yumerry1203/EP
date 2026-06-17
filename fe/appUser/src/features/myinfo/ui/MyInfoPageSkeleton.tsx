import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { SkeletonRect } from '@/shared/ui/skeleton'
/**
 * 내정보 페이지 스켈레톤
 *
 * 레이아웃:
 *   ① bg-primary-20 헤더 — 이름 + 이메일 + 소속 카드
 *   ② 통계 박스 (초대/참가/불참 3칸)
 *   ③ 조직 변경 버튼 행
 */
export const MyInfoPageSkeleton = () => {
  return (
  <SafeAreaView className="flex-1 bg-background" edges={['bottom']}>
    <View className="flex-1">
      {/* ① 헤더 영역 */}
      <View className="bg-primary-20 px-6 pt-8 pb-0">
        {/* 이름 + 프로필 조회 버튼 */}
        <View className="flex-row justify-between items-center mb-2">
          <SkeletonRect width={120} height={28} />
          <SkeletonRect width={80} height={32} className="rounded-lg" />
        </View>

        {/* 이메일 */}
        <View className="flex-row items-center gap-2 mb-2.5">
          <SkeletonRect width={16} height={16} className="rounded-full" />
          <SkeletonRect width={180} height={14} />
        </View>

        {/* 소속 카드 (primary 배경) */}
        <View className="bg-primary rounded-t-3xl px-6 pt-5 pb-8 flex-row items-center justify-between gap-2">
          <SkeletonRect width={160} height={20} className="opacity-50" />
          <SkeletonRect width={56} height={24} className="rounded-full opacity-50" />
        </View>
      </View>

      {/* ② 통계 박스 */}
      <View className="px-6 pt-9 pb-2.5 flex-1">
        <View className="bg-primary-10 rounded-3xl p-4 flex-row mb-6">
          {(['item-invited', 'item-participated', 'item-absent'] as const).map((key, i) => (
            <View key={key} className="flex-1 items-center gap-3">
              <SkeletonRect width={32} height={32} className="rounded-full" />
              <SkeletonRect width={48} height={12} />
              <SkeletonRect width={32} height={24} />
              {i < 2 && (
                <View className="absolute right-0 top-2 w-px h-5 bg-input" />
              )}
            </View>
          ))}
        </View>

        {/* ③ 조직 변경 행 */}
        <SkeletonRect width="100%" height={60} className="rounded-lg" />
      </View>
    </View>
  </SafeAreaView>
  )
}

MyInfoPageSkeleton.displayName = 'MyInfoPageSkeleton'
