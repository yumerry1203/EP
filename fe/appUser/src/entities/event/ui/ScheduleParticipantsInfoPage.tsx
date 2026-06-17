import { router, useLocalSearchParams } from 'expo-router'
import { ScrollView, View } from 'react-native'

import { useGetScheduleParticipants } from '@/entities/event/useGetScheduleParticipants'
import { useDesignScale } from '@/shared/lib/design-scale'
import { DetailHeader } from '@/shared/ui/detail-header'
import type { ScheduleTagType } from '@/shared/ui/schedule-tag'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { SkeletonRect } from '@/shared/ui/skeleton'
import { Text } from '@/shared/ui/text'

/**
 * 인원 정보 페이지 — 운영자 전용
 *
 * route params:
 * - eventScheduleCode: 일정 코드 (ScheduleItem.id)
 * - scheduleType: 일정 유형 태그 코드
 * - scheduleIndex: 일정 순번 (원형 번호)
 * - scheduleName: 일정명
 * - timeRange: "HH:mm ~ HH:mm"
 * - departure: 출발지 (이동형)
 * - destination: 도착지 (이동형) / 일반형에선 장소
 * - isMove: '1' | '0'  (이동형 여부)
 *
 * 일정 헤더 데이터는 ScheduleDetailPage 가 이미 캐시에서 읽은 값을 query param 으로 전달.
 * 참가자 목록만 getEventScheduleParticipantRegisteredList 로 별도 API 호출.
 *
 * 디자인 정본: Figma 이동=10064-26373 / 일반=10323-154194
 */
export const ScheduleParticipantsInfoPage = () => {
  const params = useLocalSearchParams<{
    eventScheduleCode: string
    scheduleType?: string
    scheduleIndex?: string
    scheduleName?: string
    timeRange?: string
    departure?: string
    destination?: string
    isMove?: string
  }>()

  const eventScheduleCode = params.eventScheduleCode
  const scheduleType = (params.scheduleType ?? 'etc') as ScheduleTagType
  const scheduleIndex = params.scheduleIndex ? Number(params.scheduleIndex) : undefined
  const scheduleName = params.scheduleName ?? ''
  const timeRange = params.timeRange ?? ''
  const departure = params.departure ?? ''
  const destination = params.destination ?? ''
  const isMove = params.isMove === '1'

  const { participants, isLoading } = useGetScheduleParticipants(eventScheduleCode)
  const { sw } = useDesignScale()

  const hasIndex = scheduleIndex != null && scheduleIndex >= 1

  return (
    <View className="flex-1 bg-background">
      <DetailHeader title="인원 정보" leadingIcon="close" onBack={() => router.back()} />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* 일정 유형 태그 + 번호 원형 + 일정명 */}
        <View className="gap-3 px-6 pb-5 pt-4">
          <ScheduleTag type={scheduleType} />

          <View className="flex-row items-center gap-3">
            {hasIndex && (
              <View
                className="h-8 w-8 items-center justify-center rounded-full bg-point-navy"
                accessibilityLabel={`${scheduleIndex}번 일정`}
              >
                <Text variant="m-6" className="text-white">
                  {scheduleIndex}
                </Text>
              </View>
            )}
            <Text variant="m-4" className="flex-1 text-foreground" numberOfLines={2}>
              {scheduleName || '-'}
            </Text>
          </View>
        </View>

        {/* 시간 / 출발지·도착지 or 장소 라벨-값 행 */}
        <View className="gap-3 px-6 pb-5">
          <InfoRow label="시간" value={timeRange || '-'} />
          {isMove ? (
            <>
              <InfoRow label="출발지" value={departure || '-'} />
              <InfoRow label="도착지" value={destination || '-'} />
            </>
          ) : (
            destination.length > 0 && <InfoRow label="장소" value={destination} />
          )}
        </View>

        {/* divider */}
        <View className="h-px bg-disabled" />

        {/* 참가자 헤더 */}
        <View className="flex-row items-center justify-between px-6 pb-4 pt-5">
          <Text variant="m-6" className="text-foreground">
            참가자
          </Text>
          <Text variant="m-6" className="text-primary">
            {isLoading ? '-' : `${participants.length}명`}
          </Text>
        </View>

        {/* 이름 카드 목록 */}
        <View className="gap-3 px-6 pb-8">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <SkeletonRect key={`skel-${i}`} height={52} className="rounded-lg" />
            ))
          ) : participants.length === 0 ? (
            <View className="items-center py-10">
              <Text variant="m-9" className="text-gray-1">
                참가자가 없습니다.
              </Text>
            </View>
          ) : (
            participants.map((p) => (
              <View
                key={String(p.userClientNo)}
                style={{ height: sw(72) }}
                className="justify-center rounded-lg border border-input bg-background px-5"
                accessibilityRole="text"
                accessibilityLabel={p.name}
              >
                <Text variant="m-8" className="text-foreground" numberOfLines={2}>
                  {p.name}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  )
}

ScheduleParticipantsInfoPage.displayName = 'ScheduleParticipantsInfoPage'

// ─── 내부 헬퍼 컴포넌트 ────────────────────────────────────────────────────────

interface InfoRowProps {
  label: string
  value: string
}

const InfoRow = ({ label, value }: InfoRowProps) => (
  <View className="flex-row items-center">
    <Text variant="m-7" className="text-gray-2">
      {label}
    </Text>
    <Text variant="m-7" className="flex-1 text-right text-gray-3" numberOfLines={1}>
      {value}
    </Text>
  </View>
)

InfoRow.displayName = 'InfoRow'
