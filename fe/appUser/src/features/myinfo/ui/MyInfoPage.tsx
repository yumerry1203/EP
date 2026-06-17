import IconNavArrowDown from '@assets/images/common/icon_arrow_down.svg'
import IconEventAbsence from '@assets/images/icons/icon_event_absence.svg'
import IconEventInvite from '@assets/images/icons/icon_event_invite.svg'
import IconEventParticipation from '@assets/images/icons/icon_event_participation.svg'
import IconMsg from '@assets/images/icons/icon_msg.svg'
import { borderRadius, gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { ENV } from '@/shared/config/env'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { useMyInfoPage } from '../useMyInfoPage'
import { MyInfoPageSkeleton } from './MyInfoPageSkeleton'

export const MyInfoPage = () => {
  const {
    myInfo,
    isLoading,
    // pendingEventCount,
    handleProfileClick,
    handleOrgChangeClick,
    // handlePendingEventsClick,
    handleLogoutClick,
  } = useMyInfoPage()
  const { sw } = useDesignScale()

  if (isLoading || !myInfo) return <MyInfoPageSkeleton />
  return (
    <View className="flex-1 bg-background">
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        className="pt-2 flex-1 bg-background"
        contentContainerStyle={styles.scrollContent}
      >
        <View className="bg-primary-20 px-6" style={{ paddingTop: sw(24) }}>
          <View style={{ marginBottom: sw(40) }} className="flex-col">
            <View className="flex-row justify-between mb-2">
              <Text variant="m-2" className="text-foreground">{myInfo.userName} 님</Text>
              <Button variant="muted" size="sm" onPress={handleProfileClick}>
                프로필 조회
              </Button>
            </View>
            <View className="flex-row items-center gap-2">
              <IconMsg width={16} height={16} />
              <Text variant="m-11" className="text-gray-3">{myInfo.userEmail}</Text>
            </View>
          </View>
          <View
            className="rounded-t-xl px-6 pt-5 pb-5 flex-row items-start justify-between gap-2 mt-2.5 relative"
          >
             <LinearGradient
              colors={gradientColors.primary}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{
                position: 'absolute',
                left: '50%',
                bottom: -11,
                width: 40,
                height: 40,
                borderRadius: borderRadius.full,
                backgroundColor: 'transparent',
              }}
            />
            <LinearGradient
              colors={gradientColors.primary}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[
                StyleSheet.absoluteFill,
                {
                  borderTopLeftRadius: borderRadius.xl,
                  borderTopRightRadius: borderRadius.xl,
                },
              ]}
              pointerEvents="none"
            />
            <Text variant="m-4" className="text-white flex-1">{myInfo.organizationName}</Text>
            <Badge variant={myInfo.organizationRoleVariant}>
              {myInfo.organizationRole}
            </Badge>
          </View>
        </View>

        <View style={{ paddingTop: sw(35), paddingHorizontal: sw(24) }}>
          <View className="bg-primary-10 rounded-xl flex-row" style={{ marginBottom: sw(24), padding: sw(20) }}>
            <View className="flex-1 items-center">
              <IconEventInvite width={32} height={32} />
              <Text variant="m-11" className="text-gray-3 text-center mt-3">초대 행사</Text>
              <Text variant="title-3" className="text-foreground">{myInfo.eventInvited}</Text>
            </View>
            <View className="w-px bg-input" style={{ marginVertical: sw(10), height: sw(80), marginHorizontal: sw(12) }} />
            <View className="flex-1 items-center">
              <IconEventParticipation width={32} height={32} />
              <Text variant="m-11" className="text-gray-3 text-center mt-3">참가 행사</Text>
              <Text variant="title-3" className="text-foreground">
                {myInfo.eventParticipated}
              </Text>
            </View>
            <View className="w-px bg-input" style={{ marginVertical: sw(10), height: sw(80), marginHorizontal: sw(12) }} />
            <View className="flex-1 items-center">
              <IconEventAbsence width={32} height={32} />
              <Text variant="m-11" className="text-gray-3 text-center mt-3">불참 행사</Text>
              <Text variant="title-3" className="text-foreground">{myInfo.eventAbsent}</Text>
            </View>
          </View>
          <View>
            {/* {pendingEventCount > 0 && (
              <Pressable
                onPress={handlePendingEventsClick}
                className="flex-row items-center justify-between h-14 px-6 bg-background border border-input rounded-lg"
                accessibilityRole="button"
                accessibilityLabel="대기 행사"
              >
                <View className="flex-row items-center gap-2">
                  <Text variant="m-7" className="text-gray-2">대기 행사</Text>
                  <Badge variant="danger">{pendingEventCount}</Badge>
                </View>
                <IconNavArrowDown width={20} height={20} style={{ transform: [{ rotate: '-90deg' }] }} />
              </Pressable>
            )} */}

            <Pressable
              onPress={handleOrgChangeClick}
              className="flex-row items-center justify-between bg-background border border-input rounded-lg"
              style={{ height: sw(60), paddingHorizontal: sw(20) }}
              accessibilityRole="button"
              accessibilityLabel="조직 변경"
            >
              <Text variant="m-7" className="text-gray-4">조직 변경</Text>
              <IconNavArrowDown width={20} height={20} style={{ transform: [{ rotate: '-90deg' }] }} />
            </Pressable>
          </View>
        </View>

        {/* 조직 변경 ~ 로그아웃: 최소 32px 간격, 뷰포트가 더 길면 로그아웃이 하단으로 밀림 (스크롤 시 함께 이동) */}
        <View style={{ flexGrow: 1, minHeight: sw(32) }} />
        <View
          className="flex-row items-end justify-center gap-4"
          style={{ paddingHorizontal: sw(24), paddingBottom: sw(40) }}
        >
          <Pressable onPress={handleLogoutClick} hitSlop={8} accessibilityRole="button" accessibilityLabel="로그아웃">
            <Text variant="m-10" className="text-gray-2 underline">로그아웃</Text>
          </Pressable>
          <View className="w-px h-6 bg-input" />
          <Text variant="m-10" className="text-gray-1">앱 버전 {ENV.APP_VERSION}</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
})

MyInfoPage.displayName = 'MyInfoPage'
