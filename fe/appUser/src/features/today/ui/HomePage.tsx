import { colors as efColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { ActivityIndicator, ScrollView, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { formatDate } from '@/shared/lib/utils'
import { TabHeader } from '@/shared/ui/tab-header'
import { Text } from '@/shared/ui/text'

import { useTodayPage } from '../useTodayPage'
import { CheckInModalContainer } from './CheckInModalContainer'
import { EmptyPage } from './EmptyPage'
import { TodayEventList } from './TodayEventList'
import { TodaySchedule } from './TodaySchedule'
import { UpcomingEventList } from './UpcomingEventList'
import { Weather } from './Weather'

/**
 * TODAY 홈 화면
 *
 * 행사 상태(TodayStatus)에 따라 4가지 뷰를 전환한다.
 * - EMPTY: 빈 상태
 * - ONGOING_SINGLE: 단일 행사 일정 상세
 * - ONGOING_MULTI: 진행중 행사 카드 목록
 * - UPCOMING: 예정 행사 가로 스와이프
 */
export const HomePage = () => {
  const { sw } = useDesignScale()
  const todayPage = useTodayPage()
  const {
    status,
    currentEvent,
    inProgressEvents,
    preparedEvents,
    weather,
    isLoading,
    eventNotice,
    managerContacts,
    scheduleDateGroupList,
    checkinScheduleList,
    uniformRows,
    ddayByEventCode,
  } = todayPage
  const showWeather = !!weather

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" />
      </View>
    )
  }

  const todayLabel = formatDate(new Date(), 'yyyy년 MM월 dd일')
  const headerTitle = status === 'ONGOING_SINGLE' && currentEvent ? currentEvent.name : 'TODAY'
  const renderContent = () => {
    switch (status) {
      case 'EMPTY':
        return <EmptyPage />

      case 'ONGOING_SINGLE':
        return currentEvent ? (
          <TodaySchedule
            event={currentEvent}
            sheetData={{ eventNotice, managerContacts }}
            scheduleDateGroupList={scheduleDateGroupList}
            uniformRows={uniformRows}
          />
        ) : null

      case 'ONGOING_MULTI':
        return <TodayEventList events={inProgressEvents} />

      case 'UPCOMING':
        return <UpcomingEventList events={preparedEvents} ddayByEventCode={ddayByEventCode} />

      default:
        return null
    }
  }
  return (
    <View className="flex-1 bg-background">
      <LinearGradient
        colors={[efColors.primary[10], efColors.background]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: status === 'UPCOMING' ? sw(291) : sw(432),
        }}
      />

      <TabHeader title={headerTitle} className="bg-transparent" />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: status === 'EMPTY' ? 0 : 60 }}
      >
        {/* 날짜 */}
        <View style={{ paddingTop: sw(24), paddingHorizontal: sw(24) }}>
          {status !== 'ONGOING_SINGLE' && (
            <Text variant="m-5" className="text-foreground">
              {todayLabel}
            </Text>
          )}
        </View>

        {/* 날씨 (F7: weather 데이터 없으면 영역 제거) */}
        {status !== 'EMPTY' && showWeather && (
          <View style={{ marginTop: sw(32), paddingHorizontal: sw(24) }}>
            <Weather data={weather} />
          </View>
        )}

        {/* 상태별 컨텐츠 */}
        <View className="flex-1 px-6">{renderContent()}</View>

        {/* Weather copyright */}
        {status !== 'EMPTY' && showWeather && (
          <View className="items-center px-6" style={{ marginTop: sw(48) }}>
            <Text variant="m-12" className="text-gray-1">
              Weather data &#169; WeatherAPI.com
            </Text>
          </View>
        )}
      </ScrollView>

      {/* 일정 체크인 모달 — 푸시(APPPU-019) 탭 / TODAY 자동감지가 store 로 연다 (checkinScheduleList 단일 소스) */}
      <CheckInModalContainer checkinScheduleList={checkinScheduleList} />
    </View>
  )
}

HomePage.displayName = 'HomePage'
