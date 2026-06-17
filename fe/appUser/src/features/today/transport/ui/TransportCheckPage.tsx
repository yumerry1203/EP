import IconBack from '@assets/images/icons/icon_back.svg'
import { router } from 'expo-router'
import { View } from 'react-native'

import { AppList } from '@/shared/components/app-list'
import { Badge } from '@/shared/ui/badge'
import { DetailHeader } from '@/shared/ui/detail-header'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import { useTransportCheck } from '../useTransportCheck'

/**
 * TODAY > 교통 배차 정보 > 인원 체크 화면 (관리자 전용)
 *
 * - X 닫기(router.back()) + "인원 체크" 헤더
 * - 일정 태그 + 일정 정보 (시간/출발지/도착지)
 * - 배정: N/전체명 (primary 색상)
 * - "대기자만 보기" 토글
 * - 참가자 목록: 이름 + Badge(배정/대기)
 */
export const TransportCheckPage = () => {
  const {
    isLoading,
    participantList,
    assignedCount,
    totalCount,
    showUnassignedOnly,
    setShowUnassignedOnly,
    scheduleInfo,
  } = useTransportCheck()

  return (
    <View className="flex-1 bg-background">
      <DetailHeader
        title="인원 체크"
        onBack={() => router.back()}
      />

      {/* 일정 정보 헤더 */}
      <View className="px-6 py-4 bg-primary-10">
        <Text variant="m-7" className="text-foreground" numberOfLines={1}>
          {scheduleInfo.scheduleName}
        </Text>
        <View className="flex-row items-center gap-2 mt-2">
          <Text variant="m-9" className="text-gray-3">
            {scheduleInfo.departurePlaceName}
          </Text>
          <IconBack
            width={12}
            height={12}
            style={{ transform: [{ rotate: '180deg' }] }}
          />
          <Text variant="m-9" className="text-gray-3">
            {scheduleInfo.arrivalPlaceName}
          </Text>
        </View>
        <View className="flex-row items-center gap-2 mt-2">
          <Badge variant="primary-light">{scheduleInfo.transportIdentifier}</Badge>
        </View>
      </View>

      {/* 배정 현황 + 토글 */}
      <View className="px-6 py-3 flex-row justify-between items-center">
        <View className="flex-row items-center gap-2">
          <Text variant="m-9" className="text-gray-2">배정</Text>
          <Text variant="m-7" className="text-primary">
            {assignedCount}/{totalCount}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text variant="m-10" className="text-gray-2">대기자만 보기</Text>
          <Switch
            checked={showUnassignedOnly}
            onValueChange={setShowUnassignedOnly}
            accessibilityLabel="대기자만 보기"
          />
        </View>
      </View>

      {/* 참가자 목록 */}
      <AppList
        data={participantList}
        isLoading={isLoading}
        keyExtractor={(item) => String(item.userClientNo)}
        renderItem={({ item }) => {
          const isAssigned = item.assignedTransportNo != null
          return (
            <View className="flex-row items-center justify-between px-6 py-3 border-b border-input">
              <View className="flex-row items-center gap-3">
                <Text variant="m-8" className="text-foreground">
                  {item.nickname}
                </Text>
                {item.orgnzName ? (
                  <Text variant="m-10" className="text-gray-2">
                    {item.orgnzName}
                  </Text>
                ) : null}
              </View>
              <Badge variant={isAssigned ? 'primary' : 'default'}>
                {isAssigned ? '배정' : '대기'}
              </Badge>
            </View>
          )
        }}
        emptyComponent={
          <View className="items-center justify-center py-20">
            <Text variant="m-8" className="text-gray-1">
              참가자가 없습니다.
            </Text>
          </View>
        }
      />
    </View>
  )
}

TransportCheckPage.displayName = 'TransportCheckPage'
