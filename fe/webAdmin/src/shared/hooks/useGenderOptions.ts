import type { CodeListItem } from '@repo/common-code'
import { useCodeList } from '@repo/common-code'
import { useMemo } from 'react'

import type { RadioCardItem } from '@/shared/ui/radio-card'

import { useGuestCodeList } from './useGuestCodeList'

/** value: male/female(폼용) | 공통코드 codeId(서버·DB) */
export type GenderValueType = 'ui' | 'code'

const ICON_FILL_CLASS = 'w-full h-full'

const GENDER_ICONS: Record<string, { url: string; active: string }> = {
  M: { url: '/images/common/icon_male.svg', active: '/images/common/icon_male_color.svg' },
  F: { url: '/images/common/icon_female.svg', active: '/images/common/icon_female_color.svg' },
}

interface GenderOptionsParams {
  valueType?: GenderValueType
  iconClassName?: string
  /** 기본 true — displayYn 'N' 제외. 전체(혼합·미배정 등)가 필요하면 false */
  excludeDisplayN?: boolean
}

/** 공통 매핑: GENDER 코드 리스트 → RadioCardItem[] */
const toGenderRadioCardItems = (
  list: CodeListItem[],
  valueType: GenderValueType,
  iconClass: string
): RadioCardItem[] =>
  list.map(({ value: codeId, label: codeName }, i): RadioCardItem => {
    const upper = codeId.toUpperCase()
    const uiValue =
      upper === 'F' ? 'female' : upper === 'M' ? 'male' : i === 0 ? 'male' : 'female'
    const icons = GENDER_ICONS[upper] ?? (i === 0 ? GENDER_ICONS['M'] : GENDER_ICONS['F'])
    return {
      value: valueType === 'code' ? codeId : uiValue,
      label: codeName,
      iconUrl: icons.url,
      iconActiveUrl: icons.active,
      iconClassName: iconClass,
    }
  })

/**
 * 성별 옵션 (서버 common-code GENDER 기반 — 인증 화면용)
 * - excludeDisplayN(기본 true): `useCodeList('GENDER', true)`와 동일 — displayYn 'N' 제외
 * - valueType 'code': value = GENDER codeId
 * - valueType 'ui': value male/female (codeId M→male, F→female, 그 외는 순서상 앞·뒤)
 */
export const useGenderOptions = (params?: GenderOptionsParams) => {
  const excludeDisplayN = params?.excludeDisplayN ?? true
  const { list, isLoading } = useCodeList('GENDER', excludeDisplayN)
  const valueType = params?.valueType ?? 'code'
  const iconClass = params?.iconClassName ?? ICON_FILL_CLASS

  const options = useMemo(
    () => toGenderRadioCardItems(list, valueType, iconClass),
    [list, valueType, iconClass]
  )

  return { options, isLoading }
}

/**
 * 성별 옵션 (정적 SSOT 기반 — 비인증 화면용)
 *
 * 회원가입 등 `CommonCodeProvider`가 fetch하지 않는 화면에서 사용한다.
 * 매핑·아이콘 규칙은 `useGenderOptions`와 동일.
 */
export const useGuestGenderOptions = (params?: GenderOptionsParams) => {
  const excludeDisplayN = params?.excludeDisplayN ?? true
  const { list, isLoading } = useGuestCodeList('GENDER', excludeDisplayN)
  const valueType = params?.valueType ?? 'code'
  const iconClass = params?.iconClassName ?? ICON_FILL_CLASS

  const options = useMemo(
    () => toGenderRadioCardItems(list, valueType, iconClass),
    [list, valueType, iconClass]
  )

  return { options, isLoading }
}
