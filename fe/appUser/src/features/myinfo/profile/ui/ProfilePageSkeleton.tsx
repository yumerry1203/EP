import { typography } from '@repo/design-token/tokens'
import { ScrollView, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { SkeletonRect } from '@/shared/ui/skeleton'
/** ProfilePage 타이포와 동일 (m-4 제목 · m-7/m-6 필드 · m-11 링크) */
const TYPO = {
  section: typography['m-4'].lineHeight,
  field: typography['m-7'].lineHeight,
  link: typography['m-11'].lineHeight,
} as const

/** 수정 버튼: ProfilePage `h-12` (= 48dp) */
const BUTTON_HEIGHT = 48

/**
 * 프로필 조회 페이지 스켈레톤 — 실제 폼과 동일한 섹션·필드 행 높이(lineHeight)
 */
const ProfileFieldRowSkeleton = ({ valueWidth }: { valueWidth: number }) => (
  <View className="flex-row items-center justify-between">
    <SkeletonRect width={72} height={TYPO.field} className="rounded-sm" />
    <SkeletonRect width={valueWidth} height={TYPO.field} className="rounded-sm" />
  </View>
)
ProfileFieldRowSkeleton.displayName = 'ProfileFieldRowSkeleton'

export const ProfilePageSkeleton = () => {
  const { sw } = useDesignScale()
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: sw(24), paddingBottom: sw(36) }}
        showsVerticalScrollIndicator={false}
      >
      <View>
        <SkeletonRect width={88} height={TYPO.section} className="mb-6 rounded-sm" />
        <View className="gap-4">
          <ProfileFieldRowSkeleton valueWidth={120} />
          <ProfileFieldRowSkeleton valueWidth={190} />
          <ProfileFieldRowSkeleton valueWidth={140} />
          <ProfileFieldRowSkeleton valueWidth={48} />
          <View className="flex-row items-center justify-between">
            <SkeletonRect width={56} height={TYPO.field} className="rounded-sm" />
            <SkeletonRect width={64} height={TYPO.link} className="rounded-sm" />
          </View>
        </View>
        <SkeletonRect width="100%" height={BUTTON_HEIGHT} className="mt-6 rounded-lg" />
      </View>

      <View className="h-px bg-input" style={{ marginVertical: sw(40) }} />

      <View>
        <SkeletonRect width={128} height={TYPO.section} className="mb-6 rounded-sm" />
        <View className="gap-4">
          <ProfileFieldRowSkeleton valueWidth={150} />
          <ProfileFieldRowSkeleton valueWidth={72} />
          <ProfileFieldRowSkeleton valueWidth={96} />
        </View>
      </View>
      </ScrollView>
    </View>
  )
}

ProfilePageSkeleton.displayName = 'ProfilePageSkeleton'
