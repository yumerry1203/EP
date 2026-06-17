import IconEmptyEvent from '@assets/images/common/icon_empty_event.svg'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native'

import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { colors } from '@/shared/config/theme'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { Text } from '@/shared/ui/text'

import { partitionClientSelectList } from '../lib/clientSelect'
import { useInviteResponse } from '../useInviteResponse'
import { useSelectClient } from '../useSelectClient'
import { InvitedOrgCard } from './InvitedOrgCard'
import { JoinedOrgCard } from './JoinedOrgCard'

/**
 * 조직 선택 페이지 (LOGIN → CLIENT_SELECT 후 조직 선택)
 *
 * `clientSelectList` 를 `inviteStatus` 기준으로 분리해 표시한다.
 * - `inviteStatus === 'W'` → 초대된 조직 (수락/거절 액션 필요)
 * - 그 외 (`'A'` 등)         → 가입 조직 (바로가기)
 */
export const SelectOrgPage = () => {
  const clientSelectList = useAuthFlowStore((s) => s.clientSelectList)
  const { selectingId, handleSelectOrg } = useSelectClient()
  const { respondingId, respondingMode, handleAccept, handleReject } = useInviteResponse()
  const [showInviteInfo, setShowInviteInfo] = useState(false)
  const isAnyActionInFlight = selectingId !== null || respondingId !== null

  const { joinedOrgs, invitedOrgs } = useMemo(
    () => partitionClientSelectList(clientSelectList),
    [clientSelectList],
  )

  if (clientSelectList.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-col gap-8 px-6 py-6">
        {/* 가입 조직 */}
        {joinedOrgs.length > 0 && (
          <View className="flex-col gap-4">
            <Text variant="m-4" className="text-foreground">가입 조직</Text>
            {joinedOrgs.map((item) => (
              <JoinedOrgCard
                key={item.userClientNo}
                clientName={item.clientName}
                orgnzName={item.orgnzName}
                userRole={item.userRole}
                userRoleName={item.userRoleName}
                loading={selectingId === item.clientNo}
                disabled={isAnyActionInFlight}
                onPress={() => handleSelectOrg(item.clientNo)}
              />
            ))}
          </View>
        )}

        {/* 초대된 조직 */}
        <View className="flex-col gap-6">
          <Text variant="m-4" className="text-foreground">초대된 조직</Text>

          {invitedOrgs.length > 0 ? (
            <View className="flex-col gap-4">
              {invitedOrgs.map((item) => {
                const isResponding = respondingId === item.userClientNo
                return (
                  <InvitedOrgCard
                    key={item.userClientNo}
                    clientName={item.clientName}
                    orgnzName={item.orgnzName}
                    userRole={item.userRole}
                    userRoleName={item.userRoleName}
                    tokenExpireDate={item.tokenExpireDate}
                    acceptLoading={isResponding && respondingMode === 'accept'}
                    rejectLoading={isResponding && respondingMode === 'reject'}
                    disabled={isAnyActionInFlight}
                    onAccept={() =>
                      handleAccept({
                        userClientNo: item.userClientNo,
                        userInviteNo: item.userInviteNo,
                        clientName: item.clientName,
                        orgnzName: item.orgnzName,
                      })
                    }
                    onReject={() =>
                      handleReject({
                        userClientNo: item.userClientNo,
                        userInviteNo: item.userInviteNo,
                        clientName: item.clientName,
                        orgnzName: item.orgnzName,
                      })
                    }
                  />
                )
              })}
            </View>
          ) : (
            <View className="flex-col items-center gap-4 p-6 bg-muted rounded-md">
              <IconEmptyEvent width={46} height={50} />
              <Text variant="m-10" className="text-gray-1">초대 받은 조직이 없습니다.</Text>
            </View>
          )}

          <Pressable
            onPress={() => setShowInviteInfo(true)}
            accessibilityRole="button"
            accessibilityLabel="초대 받은 조직이 안 보여요"
          >
            <Text variant="body-7" className="text-gray-2 underline text-center">
              초대 받은 조직이 안 보여요.
            </Text>
          </Pressable>
        </View>
      </View>

      <AppBottomSheet
        open={showInviteInfo}
        onOpenChange={setShowInviteInfo}
        title="초대 받은 조직이 안 보여요"
        snapPoints={['35%']}
        confirmText="확인"
        onConfirm={() => setShowInviteInfo(false)}
      >
        <View className="px-6 py-4">
          <Text variant="m-8" className="text-gray-3">
            {'초대 기한이 만료된 조직은 확인하실 수 없습니다.\n참가가 필요하신 경우, 해당 조직의 관리자에게 초대를 요청해 주세요.'}
          </Text>
        </View>
      </AppBottomSheet>
    </ScrollView>
  )
}

SelectOrgPage.displayName = 'SelectOrgPage'
