import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'

import { useTransportInfo } from '@/features/today/transport/useTransportInfo'
import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'
import { DetailHeader } from '@/shared/ui/detail-header'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

/**
 * TODAY > 교통 배차 정보 > 인원 정보 화면 (Figma 10064-26373)
 *
 * getToday 캐시에서 교통수단·일정 정보를 읽어 표시.
 * 추가 API 호출 없음.
 *
 * 레이아웃:
 * - X 닫기 헤더 ("인원 정보")
 * - 일정 유형 태그 + 번호 원형 + 일정명
 * - 시간 / 출발지 / 도착지 라벨-값 행
 * - divider
 * - 참가자 헤더 (참가자 / N명)
 * - 이름 카드 목록 (빈 상태: "참가자가 없습니다.")
 */
export const TransportInfoPage = () => {
  const {
    index,
    scheduleType,
    scheduleName,
    timeRange,
    departurePlaceName,
    arrivalPlaceName,
    passengers,
  } = useTransportInfo()
  const { sw } = useDesignScale()

  const hasIndex = index != null && index >= 1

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
                accessibilityLabel={`${index}번 일정`}
              >
                <Text variant="m-6" className="text-white">
                  {index}
                </Text>
              </View>
            )}
            <Text
              variant="m-4"
              className={cn('flex-1 text-foreground', !hasIndex && 'ml-0')}
              numberOfLines={2}
            >
              {scheduleName || '-'}
            </Text>
          </View>
        </View>

        {/* 시간 / 출발지 / 도착지 라벨-값 행 */}
        <View className="gap-3 px-6 pb-5">
          <InfoRow label="시간" value={timeRange} />
          <InfoRow label="출발지" value={departurePlaceName || '-'} />
          <InfoRow label="도착지" value={arrivalPlaceName || '-'} />
        </View>

        {/* divider */}
        <View className="h-px bg-disabled" />

        {/* 참가자 헤더 */}
        <View className="flex-row items-center justify-between px-6 pb-4 pt-5">
          <Text variant="m-6" className="text-foreground">
            참가자
          </Text>
          <Text variant="m-6" className="text-primary">
            {passengers.length}명
          </Text>
        </View>

        {/* 이름 카드 목록 */}
        <View className="gap-3 px-6 pb-8">
          {passengers.length === 0 ? (
            <View className="items-center py-10">
              <Text variant="m-9" className="text-gray-1">
                참가자가 없습니다.
              </Text>
            </View>
          ) : (
            passengers.map((name, idx) => (
              <View
                key={`passenger-${idx}_${name}`}
                style={{ height: sw(72) }}
                className="justify-center rounded-lg border border-input bg-background px-5"
                accessibilityRole="text"
                accessibilityLabel={name}
              >
                <Text variant="m-8" className="text-foreground" numberOfLines={2}>
                  {name}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  )
}

TransportInfoPage.displayName = 'TransportInfoPage'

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
