/**
 * 성별 옵션 — 공통코드(GENDER) 연동 RN 훅
 *
 * 서버 GENDER 코드를 RadioCardGroup items 형태로 변환 (아이콘은 RN SVG 컴포넌트).
 * 비로그인 등 CommonCode store가 비었을 때 M/F 정적 폴백 (webAdmin `useGenderOptions` 와 동일).
 *
 * - valueType 'code': value는 codeId (M/F 또는 API 정의값)
 * - valueType 'ui'  : value male/female (zod 폼 enum — signupStep2Schema 등)
 */
import IconFemale from '@assets/images/common/icon_female.svg'
import IconFemaleColor from '@assets/images/common/icon_female_color.svg'
import IconMale from '@assets/images/common/icon_male.svg'
import IconMaleColor from '@assets/images/common/icon_male_color.svg'
import { useCodeList } from '@repo/common-code'
import type { ReactNode } from 'react'
import { createElement, useMemo } from 'react'

import type { RadioCardItem } from '@/shared/ui/radio-card'
export type GenderValueType = 'code' | 'ui'

const GENDER_FALLBACK: { value: string; label: string }[] = [
  { value: 'M', label: '남성' },
  { value: 'F', label: '여성' },
]

const svgIcon = (Icon: React.ComponentType<{ width: number; height: number }>, size: number) =>
  createElement(Icon, { width: size, height: size })

const defaultIconPair = (
  codeId: string,
  index: number,
  size: number,
): { icon: ReactNode; iconActive: ReactNode } => {
  if (codeId === 'F') {
    return { icon: svgIcon(IconFemale, size), iconActive: svgIcon(IconFemaleColor, size) }
  }
  if (codeId === 'M') {
    return { icon: svgIcon(IconMale, size), iconActive: svgIcon(IconMaleColor, size) }
  }
  if (index === 0) {
    return { icon: svgIcon(IconMale, size), iconActive: svgIcon(IconMaleColor, size) }
  }
  return { icon: svgIcon(IconFemale, size), iconActive: svgIcon(IconFemaleColor, size) }
}

export const useGenderOptions = (params?: {
  valueType?: GenderValueType
  /** 기본 true — displayYn 'N' 제외 (webAdmin 과 동일) */
  excludeDisplayN?: boolean
  /** RadioCard 아이콘 크기 (pt) */
  iconSize?: number
}) => {
  const excludeDisplayN = params?.excludeDisplayN ?? true
  const { data, list, isLoading } = useCodeList('GENDER', excludeDisplayN)
  const valueType = params?.valueType ?? 'code'
  const iconSize = params?.iconSize ?? 32

  const options: RadioCardItem[] = useMemo(() => {
    const source = data.length > 0 ? list : GENDER_FALLBACK

    return source.map(({ value: codeId, label }, i) => {
      const uiValue =
        codeId === 'F' ? 'female' : codeId === 'M' ? 'male' : i === 0 ? 'male' : 'female'
      const value = valueType === 'code' ? codeId : uiValue
      const { icon, iconActive } = defaultIconPair(codeId, i, iconSize)
      return { value, label, icon, iconActive }
    })
  }, [data.length, list, valueType, iconSize])

  return { options, isLoading }
}
