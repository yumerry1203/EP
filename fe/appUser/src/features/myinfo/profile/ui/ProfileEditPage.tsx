import { View } from 'react-native'

import { useGenderOptions } from '@/entities/user/useGenderOptions'
import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Field, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { RadioCardGroup } from '@/shared/ui/radio-card'
import { Text } from '@/shared/ui/text'

import { useProfileEditPage } from '../useProfileEditPage'

export const ProfileEditPage = () => {
  const {
    formData,
    hasChanges,
    isLoading,
    handleNameChange,
    handleGenderChange,
    handlePhoneChangeClick,
    handleConfirmClick,
  } = useProfileEditPage()
  const { options: genderOptions } = useGenderOptions({ valueType: 'ui' })
  const { sw } = useDesignScale()
  return (
    <BottomButtonLayout
      button={
        <Button
          variant="gradient"
          size="lg"
          className="w-full rounded-none mt-6"
          disabled={!hasChanges || isLoading}
          loading={isLoading}
          onPress={handleConfirmClick}
        >
          확인
        </Button>
      }
    >
      <View style={{ padding: sw(24), paddingBottom: sw(24) }}>
        <Text variant="m-4" className="text-foreground mb-6">기본 정보</Text>

        <View className="gap-6">
          <Field>
            <FieldLabel>이름</FieldLabel>
            <Input
              value={formData.name}
              onChangeText={handleNameChange}
              placeholder="2자 ~ 15자 입력"
              maxLength={15}
            />
          </Field>

          <Field>
            <FieldLabel>이메일</FieldLabel>
            <Input value={formData.email} readOnly className="bg-muted" />
          </Field>

          <Field>
            <FieldLabel>휴대전화번호</FieldLabel>
            <Input value={formData.phone} readOnly className="bg-muted" />
            <Button
              variant="common"
              size="lg"
              onPress={handlePhoneChangeClick}
              className="mt-2"
            >
              변경
            </Button>
          </Field>

          <View>
            <FieldLabel>성별</FieldLabel>
            <RadioCardGroup
              items={genderOptions}
              value={formData.gender}
              columns={2}
              onChange={handleGenderChange}
            />
          </View>
        </View>
      </View>
    </BottomButtonLayout>
  )
}

ProfileEditPage.displayName = 'ProfileEditPage'
