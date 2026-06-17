import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { SmsAuthCodeInput } from '@/shared/components/sms-auth/SmsAuthCodeInput'
import { SmsPhoneInput } from '@/shared/components/sms-auth/SmsPhoneInput'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Text } from '@/shared/ui/text'

import { usePhoneChangePage } from '../usePhoneChangePage'

export const PhoneChangePage = () => {
  const {
    step,
    phoneForm,
    authCodeForm,
    timerText,
    phoneNumber,
    isSendSmsPending,
    isChangeButtonDisabled,
    handleChangeClick,
    handleResendClick,
    handleSendSms,
  } = usePhoneChangePage()
  const { sw } = useDesignScale()
  return (
    <BottomButtonLayout
      button={
        step === 1 ? (
          <Button
            size="lg"
            variant="gradient"
            className="w-full rounded-none"
            loading={isSendSmsPending}
            onPress={handleSendSms}
          >
            인증번호 받기
          </Button>
        ) : (
          <Button
            size="lg"
            variant="gradient"
            className="w-full rounded-none"
            onPress={handleChangeClick}
            disabled={isChangeButtonDisabled}
          >
            휴대전화번호 변경
          </Button>
        )
      }
    >
      <View style={{ padding: sw(24), paddingTop: sw(40) }}>
        <Text variant="m-1" className="text-foreground" style={{ marginBottom: sw(40) }}>
          {step === 1 ? '변경하실 휴대전화번호를\n입력해 주세요' : '인증번호 6자리를\n입력해 주세요'}
        </Text>

        {step === 1 && (
          <SmsPhoneInput
            form={phoneForm}
            className="mt-2.5"
            placeholder="숫자만 입력해 주세요"
          />
        )}

        {step === 2 && (
          <>
            <SmsAuthCodeInput
              form={authCodeForm}
              timerText={timerText}
              onResend={handleResendClick}
              placeholder="숫자 6자리"
              className="mt-2.5"
            />

            <View className="mt-6 gap-2">
              <Text variant="m-7" className="text-foreground">휴대전화번호</Text>
              <Input
                value={phoneNumber}
                onChangeText={() => {}}
                editable={false}
                keyboardType="phone-pad"
              />
            </View>
          </>
        )}
      </View>
    </BottomButtonLayout>
  )
}

PhoneChangePage.displayName = 'PhoneChangePage'
