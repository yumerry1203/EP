import { View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

interface PasswordRequirementsProps {
  password: string
  className?: string
  currentPassword?: string
}

interface Requirement {
  id: string
  label: string
  check: (password: string, currentPassword?: string) => boolean
}

const requirements: Requirement[] = [
  {
    id: 'lowercase',
    label: '영문',
    check: (pw) => /[a-zA-Z]/.test(pw),
  },
  {
    id: 'number',
    label: '숫자',
    check: (pw) => /[0-9]/.test(pw),
  },
  {
    id: 'special',
    label: '특수문자',
    check: (pw) => /[@$!%*#?&]/.test(pw),
  },
  {
    id: 'length',
    label: '8자~20자 이내',
    check: (pw) => pw.length >= 8 && pw.length <= 20,
  },
]

/**
 * 비밀번호 요구사항 표시 컴포넌트 (React Native)
 */
export const PasswordRequirements = ({
  password,
  className,
  currentPassword,
}: PasswordRequirementsProps) => {
  const allRequirements =
    currentPassword !== undefined
      ? [
          ...requirements,
          {
            id: 'different',
            label: '기존 비밀번호와 다름',
            check: (pw: string, currentPw?: string) => pw !== currentPw && pw.length > 0,
          },
        ]
      : requirements

  return (
    <View className={cn('flex-row flex-wrap gap-3', className)}>
      {allRequirements.map((requirement) => {
        const isValid = requirement.check(password, currentPassword)
        return (
          <View
            key={requirement.id}
            className="flex-row items-center gap-1"
          >
            <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
              <Polyline
                points="2,7 6,11 12,3"
                stroke={isValid ? colors.primary : colors.disabledForeground2}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <Text
              variant="m-12"
              className={cn(
                isValid ? 'text-primary' : 'text-disabled-foreground',
              )}
            >
              {requirement.label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

PasswordRequirements.displayName = 'PasswordRequirements'
