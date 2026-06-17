import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Field, FieldLabel, FieldSuccess } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { PasswordRequirements } from '@/shared/ui/password-requirements'
import { Text } from '@/shared/ui/text'

import { usePasswordChangePage } from '../usePasswordChangePage'

export const PasswordChangePage = () => {
  const {
    formData,
    existingPassword,
    currentPasswordValidation,
    confirmPasswordValidation,
    isChangeButtonEnabled,
    handleCurrentPasswordChange,
    handleNewPasswordChange,
    handleConfirmPasswordChange,
    handleChangeClick,
  } = usePasswordChangePage()
  const { sw } = useDesignScale()
  return (
    <BottomButtonLayout
      button={
        <Button
          variant={isChangeButtonEnabled ? 'default' : 'muted'}
          size="lg"
          className="w-full"
          disabled={!isChangeButtonEnabled}
          onPress={handleChangeClick}
        >
          변경
        </Button>
      }
    >
      <View style={{  padding: sw(24), paddingTop: sw(40) }}>
        <Text variant="m-1" className="text-foreground" style={{ marginBottom: sw(40) }}>
          비밀번호를 변경해 주세요
        </Text>

        {/* 현재 비밀번호 */}
        <Field style={{ marginBottom: sw(40) }}>
          <FieldLabel>현재 비밀번호</FieldLabel>
          <Input
            value={formData.currentPassword}
            onChangeText={handleCurrentPasswordChange}
            placeholder="사용 중인 비밀번호를 입력해 주세요"
            isPassword
            error={
              currentPasswordValidation.isValid === false &&
              currentPasswordValidation.message !== null
            }
            errorMessage={
              currentPasswordValidation.isValid === false && currentPasswordValidation.message
                ? currentPasswordValidation.message
                : undefined
            }
          />
          {currentPasswordValidation.message && currentPasswordValidation.isValid ? (
            <FieldSuccess>{currentPasswordValidation.message}</FieldSuccess>
          ) : null}
        </Field>

        {/* 새 비밀번호 */}
        <Field style={{ marginBottom: sw(16) }}>
          <FieldLabel>새 비밀번호</FieldLabel>
          <Input
            value={formData.newPassword}
            onChangeText={handleNewPasswordChange}
            placeholder="영문, 숫자, 특수문자 조합 8-20자리"
            isPassword
          />
          <View style={{ marginTop: sw(8) }}>
            <PasswordRequirements
              password={formData.newPassword}
              currentPassword={existingPassword}
            />
          </View>
        </Field>

        {/* 비밀번호 확인 */}
        <Field>
          <FieldLabel>새 비밀번호 확인</FieldLabel>
          <Input
            value={formData.confirmPassword}
            onChangeText={handleConfirmPasswordChange}
            placeholder="새 비밀번호를 다시 확인해 주세요"
            isPassword
            error={
              confirmPasswordValidation.isValid === false &&
              confirmPasswordValidation.message !== null
            }
            errorMessage={
              confirmPasswordValidation.isValid === false && confirmPasswordValidation.message
                ? confirmPasswordValidation.message
                : undefined
            }
          />
          {confirmPasswordValidation.message && confirmPasswordValidation.isValid ? (
            <FieldSuccess>{confirmPasswordValidation.message}</FieldSuccess>
          ) : null}
        </Field>
      </View>
    </BottomButtonLayout>
  )
}

PasswordChangePage.displayName = 'PasswordChangePage'
