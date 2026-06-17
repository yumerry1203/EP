import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Text } from '@/shared/ui/text'

import { useOrgWithdrawalConfirmPage } from '../useOrgWithdrawalConfirmPage'

export const OrgWithdrawalConfirmPage = () => {
  const { notices, isAgreed, isSubmitting, handleAgreementChange, handleSubmit } =
    useOrgWithdrawalConfirmPage()
  const { sw } = useDesignScale()
  return (
    <BottomButtonLayout
      button={
        <Button
          size="lg"
          className="w-full rounded-none"
          disabled={!isAgreed}
          loading={isSubmitting}
          onPress={handleSubmit}
        >
          조직 탈퇴 신청하기
        </Button>
      }
    >
      <View className="gap-10" style={{ paddingHorizontal: sw(24), paddingTop: sw(24), paddingBottom: sw(60) }}>
        {/* 헤딩 */}
        <View className="gap-1">
          <Text variant="m-4" className="text-foreground">조직 탈퇴 신청 유의사항</Text>
          <Text variant="m-11" className="text-gray-3">
            조직 탈퇴 시 아래 유의사항을 확인 후 동의해 주셔야 탈퇴 신청이 접수됩니다.
          </Text>
        </View>

        {/* 유의사항 목록 */}
        <View className="gap-4">
          {notices.map((notice) => (
            <View key={notice.number} className="bg-muted rounded-xl" style={{ gap: sw(16), padding: sw(24) }}>
              {/* 번호 아이콘 + 제목 */}
              <View className="flex-row items-center gap-2">
                <View className="rounded-full bg-primary-70 items-center justify-center shrink-0" style={{ width: sw(26), height: sw(26) }}>
                  <Text variant="m-6" className="text-white">{notice.number}</Text>
                </View>
                <Text variant="m-9" className="text-foreground flex-1">
                  {notice.title}
                </Text>
              </View>
              {/* 내용 */}
              <Text variant="m-11" className="text-gray-3">{notice.description}</Text>
            </View>
          ))}
        </View>
        {/* 동의 체크박스 */}
        <Checkbox
          checked={isAgreed}
          onValueChange={handleAgreementChange}
          label="유의사항을 모두 확인하였으며 동의합니다."
        />
      </View>
    </BottomButtonLayout>
  )
}

OrgWithdrawalConfirmPage.displayName = 'OrgWithdrawalConfirmPage'
