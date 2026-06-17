import { router, useLocalSearchParams } from 'expo-router'
import * as React from 'react'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useSignupStore } from '@/features/auth/signupStore'
import { useGetInviteInfo } from '@/features/invitation/useInvitation'
import { colors } from '@/shared/config/theme'
import { toHref } from '@/shared/lib/router'
import { useToastStore } from '@/shared/stores/toastStore'
import { Text } from '@/shared/ui/text'
const normalizeParam = (value: string | string[] | undefined): string | undefined => {
  const s = value === undefined ? undefined : Array.isArray(value) ? value[0] : value
  if (s === undefined || s === '') return undefined
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/**
 * 초대 딥링크 진입점 — `/invite/{clientNameEnglish}` · 선택 쿼리 `email`
 *
 * - `email` 있음: `getInviteInfo(clientNameEnglish, email)` 후 로그인·invite-email 분기
 * - `email` 없음: 회사 영문명만 store에 넣고 invite-email에서 이메일 입력
 */
const InviteDeepLinkScreen = () => {
  const { clientNameEnglish: rawClient, email: rawEmail } = useLocalSearchParams<{
    clientNameEnglish: string
    email?: string
  }>()
  const clientNameEnglish = React.useMemo(() => normalizeParam(rawClient), [rawClient])
  const inviteEmail = React.useMemo(() => normalizeParam(rawEmail), [rawEmail])

  const setInviteData = useSignupStore((s) => s.setInviteData)
  const setInviteToken = useSignupStore((s) => s.setInviteToken)
  const setClientNameEnglish = useSignupStore((s) => s.setClientNameEnglish)
  const toast = useToastStore()

  const { data: inviteInfo, isLoading, isError } = useGetInviteInfo(clientNameEnglish, inviteEmail)

  React.useEffect(() => {
    if (!clientNameEnglish) {
      toast.error('올바르지 않은 초대 링크입니다.')
      router.replace(toHref('/(auth)/login'))
    }
  }, [clientNameEnglish, toast])

  React.useEffect(() => {
    if (!clientNameEnglish || inviteEmail) return
    setClientNameEnglish(clientNameEnglish)
    router.replace(toHref('/(auth)/invite-email'))
  }, [clientNameEnglish, inviteEmail, setClientNameEnglish])

  React.useEffect(() => {
    if (!inviteEmail || !clientNameEnglish) return
    if (!inviteInfo) return

    if (inviteInfo.expired) {
      toast.error('초대가 만료되었습니다.')
      router.replace(toHref('/(auth)/login'))
      return
    }

    setInviteData({
      email: inviteInfo.inviteEmail,
      userName: inviteInfo.inviteName,
      userInviteNo: inviteInfo.userInviteNo,
      clientNameEnglish,
    })
    setInviteToken(inviteInfo.inviteToken)

    if (inviteInfo.registeredUser) {
      router.replace(toHref('/(auth)/login'))
    } else {
      router.replace(toHref('/(auth)/invite-email'))
    }
  }, [inviteInfo, inviteEmail, clientNameEnglish, setInviteData, setInviteToken, toast])

  React.useEffect(() => {
    if (!inviteEmail || !clientNameEnglish) return
    if (isError) {
      toast.error('초대 정보를 불러올 수 없습니다.')
      router.replace(toHref('/(auth)/login'))
    }
  }, [isError, inviteEmail, clientNameEnglish, toast])

  const showLoader =
    (!!clientNameEnglish && !inviteEmail) || (!!inviteEmail && !!clientNameEnglish && isLoading)

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center px-6">
        {showLoader ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="m-7" className="text-gray-3 mt-4">
              초대 정보를 확인하고 있어요…
            </Text>
          </>
        ) : null}
      </View>
    </SafeAreaView>
  )
}
InviteDeepLinkScreen.displayName = 'InviteDeepLinkScreen'

export default InviteDeepLinkScreen
