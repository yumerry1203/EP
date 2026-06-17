import IconCLR from '@assets/images/icons/weather/CLR.svg'
import IconFOG from '@assets/images/icons/weather/FOG.svg'
import IconHRN from '@assets/images/icons/weather/HRN.svg'
import IconHSN from '@assets/images/icons/weather/HSN.svg'
import IconLRN from '@assets/images/icons/weather/LRN.svg'
import IconMCL from '@assets/images/icons/weather/MCL.svg'
import IconOVC from '@assets/images/icons/weather/OVC.svg'
import IconPCL from '@assets/images/icons/weather/PCL.svg'
import IconRAN from '@assets/images/icons/weather/RAN.svg'
import IconSHW from '@assets/images/icons/weather/SHW.svg'
import IconSLT from '@assets/images/icons/weather/SLT.svg'
import IconSNW from '@assets/images/icons/weather/SNW.svg'
import IconTHU from '@assets/images/icons/weather/THU.svg'
import { View } from 'react-native'

import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'

import type { WeatherData } from '../types'

/** 서버 weatherCategoryCode 13종 (WEATHER_CODE_CLASSIFY) */
export type WeatherCategoryCode =
  | 'CLR' | 'PCL' | 'MCL' | 'OVC' | 'FOG' | 'LRN' | 'RAN'
  | 'HRN' | 'SHW' | 'THU' | 'SNW' | 'HSN' | 'SLT'

/** weatherCategoryCode → 한글 라벨 (서버 condition 영문 대신 사용) */
const WEATHER_LABELS: Record<WeatherCategoryCode, string> = {
  CLR: '맑음', PCL: '대체로 맑음', MCL: '구름 많음', OVC: '흐림', FOG: '안개',
  LRN: '약한 비', RAN: '비', HRN: '강한 비', SHW: '소나기', THU: '뇌우',
  SNW: '눈', HSN: '강한 눈', SLT: '진눈깨비',
}

/** weatherCategoryCode → 아이콘 (@assets/images/icons/weather/{CODE}.svg) */
const WEATHER_ICONS: Record<WeatherCategoryCode, typeof IconCLR> = {
  CLR: IconCLR, PCL: IconPCL, MCL: IconMCL, OVC: IconOVC, FOG: IconFOG,
  LRN: IconLRN, RAN: IconRAN, HRN: IconHRN, SHW: IconSHW, THU: IconTHU,
  SNW: IconSNW, HSN: IconHSN, SLT: IconSLT,
}

const isWeatherCategoryCode = (v: string | null | undefined): v is WeatherCategoryCode =>
  v != null && v in WEATHER_ICONS

interface WeatherProps {
  className?: string
  data?: WeatherData | null
  /** 로딩 시에도 동일 표시(API 미사용) */
  isLoading?: boolean
}

export const Weather = ({ className, data: d, isLoading: _isLoading }: WeatherProps) => {
  if (!d) return null

  const Icon = isWeatherCategoryCode(d.categoryCode) ? WEATHER_ICONS[d.categoryCode] : null
  const label = isWeatherCategoryCode(d.categoryCode) ? WEATHER_LABELS[d.categoryCode] : null

  return (
    <View className={cn('flex-row items-center justify-between bg-transparent px-5 py-4', className)}>
      <View className="flex-1 gap-0.5">
        {d.regionName ? (
          <Text variant="m-4" className="text-foreground">
            {d.regionName}
          </Text>
        ) : null}
        {d.countryName ? (
          <Text variant="m-11" className="text-gray-2">
            {d.countryName}
          </Text>
        ) : null}
        <Text variant="m-10" className="text-gray-3 mt-3">
          {`최고 : ${d.highTempLabel ?? '-'}   최저 : ${d.lowTempLabel ?? '-'}`}
        </Text>
      </View>

      {Icon ? (
        <View className="items-center gap-1">
          <Icon width={72} height={72} />
          {label ? (
            <Text variant="m-10" className="text-primary">
              {label}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

Weather.displayName = 'Weather'
