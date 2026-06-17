import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { type DayItem, generateDays } from '@/shared/lib/generateDays'
import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'


// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
interface DateSliderProps {
  /**
   * 표시할 날짜 목록을 직접 지정. 제공 시 `anchorDate`/`before`/`after`로 생성하는 날짜 대신 이 목록만 표시.
   * 행사 일정처럼 특정 날짜만 보여야 할 때 사용.
   */
  dates?: DayItem[]
  /**
   * 리스트 기준 날짜 (앵커, 고정). `dates`를 제공하지 않을 때 날짜 범위를 생성하는 기준.
   */
  anchorDate?: Date
  /**
   * 현재 선택된 날짜
   */
  selectedDate: Date
  /**
   * 날짜 변경 콜백
   */
  onChange: (date: Date) => void
  /**
   * 앵커 이전 표시 일수 (기본: 0). `dates` 미제공 시에만 사용.
   */
  before?: number
  /**
   * 앵커 이후 표시 일수 (기본: 14). `dates` 미제공 시에만 사용.
   */
  after?: number
  /**
   * 추가 컨테이너 className
   */
  className?: string
  /**
   * 부모 `paddingHorizontal`(px)과 동일 값 — 이 만큼 좌우로 확장해 가로 스크롤이 화면 끝까지 닿고 타일이 잘려 보이게 함
   */
  bleedPx?: number
  /**
   * 가로 스크롤 내용 시작(첫 타일 왼쪽)·끝(마지막 타일 오른쪽) 패딩(px). 미지정이면 `bleedPx > 0`일 때만 24, 아니면 0
   */
  contentInsetHorizontalPx?: number
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const DateSlider = ({
  dates: datesProp,
  anchorDate,
  selectedDate,
  onChange,
  before = 0,
  after = 14,
  className,
  bleedPx,
  contentInsetHorizontalPx,
}: DateSliderProps) => {
  const { width: windowWidth } = useWindowDimensions()
  const days = datesProp ?? (anchorDate ? generateDays(anchorDate, before, after) : [])
  const { sw } = useDesignScale()
  const horizontalInset =
    contentInsetHorizontalPx ??
    (bleedPx != null && bleedPx > 0 ? 24 : 0)

  const scroll = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      bounces={false}
      contentContainerStyle={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: sw(12),
        paddingLeft: horizontalInset,
        paddingRight: horizontalInset,
      }}
    >
      {days.map((item) => {
        const isActive =
          item.full.toDateString() === selectedDate.toDateString()

        return (
          <Pressable
            key={item.full.toISOString()}
            onPress={() => onChange(item.full)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${item.day} ${item.date}일`}
            className={cn(
              'rounded-lg border border-input flex-col items-center justify-center',
              isActive
                ? 'bg-primary border-primary'
                : 'bg-white border-input',
            )}
            style={{width:sw(80), height: sw(80)}}
          >
            <Text
              variant="m-12"
              className={cn(
                isActive ? 'text-white' : 'text-gray-2',
              )}
            >
              {item.day}
            </Text>
            <Text
              variant="m-6"
              className={cn(
                'mt-1',
                isActive ? 'text-white' : 'text-foreground',
              )}
            >
              {item.date}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )

  if (bleedPx != null && bleedPx > 0) {
    return (
      <View
        className={className}
        style={{
          width: windowWidth,
          marginLeft: -bleedPx,
          marginRight: -bleedPx,
          alignSelf: 'center',
        }}
      >
        {scroll}
      </View>
    )
  }

  return <View className={className}>{scroll}</View>
}

DateSlider.displayName = 'DateSlider'
