import IconEmail from '@assets/images/common/icon_email.svg'
import { zodResolver } from '@hookform/resolvers/zod'
import { router } from 'expo-router'
import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Pressable, StyleSheet, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'

import { AppImage } from '@/shared/components/app-image'
import { useDesignScale } from '@/shared/lib/design-scale'
import { haptic } from '@/shared/lib/haptic'
import { toHref } from '@/shared/lib/router'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Text } from '@/shared/ui/text'

import type { LoginFormData } from '../../types'
import { loginFormSchema } from '../../validation'

/** `DESIGN_DIMENSIONS.WIDTH`(360) 기준 bg_login 프레임 (피그마 수치) */
const LOGIN_BG = {
  width: 500,
  height: 500,
  left: -49,
  top: -45,
} as const

export interface LoginFormProps {
  /** 기본 이메일 값 */
  defaultEmail?: string
  /** 기본 비밀번호 값 */
  defaultPassword?: string
  /** 기본 자동 로그인 값 */
  defaultAutoLogin?: boolean
  /** 제출 중 여부 */
  isSubmitting?: boolean
  /** 서버 에러 메시지 */
  serverError?: string
  /** 폼 제출 핸들러 */
  onSubmit?: (data: LoginFormData) => void | Promise<void>
}

export const LoginForm = ({
  defaultEmail = '',
  defaultPassword = '',
  defaultAutoLogin = false,
  isSubmitting = false,
  serverError,
  onSubmit,
}: LoginFormProps) => {
  const { scale, sw } = useDesignScale()
  const bgImageStyle = useMemo(() => {
    return {
      position: 'absolute' as const,
      width: LOGIN_BG.width * scale,
      height: LOGIN_BG.height * scale,
      left: LOGIN_BG.left * scale,
      top: LOGIN_BG.top * scale,
    }
  }, [scale])
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: defaultEmail,
      password: defaultPassword,
      autoLogin: defaultAutoLogin,
    },
    mode: 'onBlur',
  })

  const emailError = errors.email?.message
  const passwordError = errors.password?.message || serverError

  const handleFormSubmit = (data: LoginFormData) => {
    onSubmit?.(data)
  }

  const handleInvitePress = () => {
    haptic.press()
    router.push(toHref('/(auth)/invite-email'))
  }

  return (
    <View style={styles.root}>
      <View style={styles.bgLayer} pointerEvents="none">
        <AppImage
          source={require('@assets/images/common/bg_login.png')}
          style={bgImageStyle}
          contentFit="cover"
        />
      </View>
      <KeyboardAwareScrollView
        className="flex-1"
        bottomOffset={0}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={{ paddingTop: sw(76), paddingHorizontal: sw(24)}}>
          {/* 타이틀 */}
          <Text variant="m-1" className="text-center text-foreground">
            {'모꼬지와 '}
            {'\n'}
            <Text variant="m-1" className="text-primary">
              {'여행을 함께'}
            </Text>
            {' 하세요!'}
          </Text>
          {/* 이메일 */}
          <View style={{ paddingTop: sw(32) }}>
            <Text variant="body-3" style={{ marginBottom: sw(8) }} className="text-foreground">
              이메일
            </Text>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="이메일 주소를 입력해 주세요."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  error={!!emailError}
                  errorMessage={emailError}
                  returnKeyType="next"
                  accessibilityLabel="이메일"
                />
              )}
            />
          </View>

          {/* 비밀번호 */}
          <View style={{ marginTop: sw(12) }}>
            <Text variant="body-3" style={{ marginBottom: sw(8) }} className="text-foreground">
              비밀번호
            </Text>
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="비밀번호를 입력해 주세요."
                  isPassword
                  autoComplete="current-password"
                  error={!!passwordError}
                  errorMessage={passwordError}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit(handleFormSubmit)}
                  accessibilityLabel="비밀번호"
                />
              )}
            />
          </View>

          {/* 자동 로그인 */}
          <View style={{ marginTop: sw(16) }}>
            <Controller
              name="autoLogin"
              control={control}
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onValueChange={field.onChange}
                  label="자동 로그인"
                  accessibilityLabel="자동 로그인"
                />
              )}
            />
          </View>

          {/* 로그인 버튼 */}
          <View style={{ marginTop: sw(24), width: '100%' }}>
            <Button
              size="lg"
              variant="gradient"
              className="w-full"
              disabled={isSubmitting}
              loading={isSubmitting}
              onPress={handleSubmit(handleFormSubmit)}
              accessibilityLabel={isSubmitting ? '로그인 중' : '로그인'}
            >
              {isSubmitting ? '로그인 중…' : '로그인'}
            </Button>
          </View>

          {/* 비밀번호 찾기 | 아이디 찾기 */}
          <View
            style={{
              marginTop: sw(24),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: sw(16),
            }}
          >
            <Pressable
              onPress={() => router.push(toHref('/(auth)/find-pw'))}
              accessibilityRole="link"
              accessibilityLabel="비밀번호 찾기"
            >
              <Text variant="m-10" className="text-gray-2">
                비밀번호 찾기
              </Text>
            </Pressable>
            <Text variant="m-10" className="text-gray-1">
              |
            </Text>
            <Pressable
              onPress={() => router.push(toHref('/(auth)/find-id'))}
              accessibilityRole="link"
              accessibilityLabel="아이디 찾기"
            >
              <Text variant="m-10" className="text-gray-2">
                아이디 찾기
              </Text>
            </Pressable>
          </View>

          {/* 초대 인증 박스 */}
          <View >
            <Pressable
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: sw(60),
                gap: sw(24),
                borderRadius: sw(8),
                paddingHorizontal: sw(24),
                paddingVertical: sw(16),
              }}
              className="bg-primary-10"
              onPress={handleInvitePress}
              accessibilityRole="button"
              accessibilityLabel="초대 이메일 인증 가기"
            >
              <View className="flex-1">
                <Text variant="m-9" className="text-gray-3">
                  초대를 받으셨나요?
                </Text>
                <Text variant="m-10" className="text-gray-2">
                  이메일 인증으로 편하게 이용하세요
                </Text>
              </View>
              <IconEmail width={sw(48)} height={sw(48)} />
            </Pressable>

            {/* 안내 텍스트 */}
            <Text variant="m-12" style={{ marginTop: sw(16) }} className="text-center text-gray-2">
              {'서비스 신청은 '}
              <Text variant="m-12" className="text-gray-3">
                웹(PC) 어드민
              </Text>
              {'에서 진행해 주세요.'}
            </Text>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bgLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
  },
})

LoginForm.displayName = 'LoginForm'
