import {
  ScheduleTypeBq,
  ScheduleTypeEd,
  ScheduleTypeEt,
  ScheduleTypeMl,
  ScheduleTypeMv,
  ScheduleTypeRm,
  ScheduleTypeTr,
} from '@repo/icons'
import * as React from 'react'
import { View } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
export type ScheduleTagType =
  | 'move'
  | 'meal'
  | 'party'
  | 'tour'
  | 'education'
  /** 공통코드 SCHEDULE_TYPE `RM` (객실) — 옵션 일정 등 */
  | 'room'
  | 'etc'

export const SCHEDULE_TAG_TEXT: Record<ScheduleTagType, string> = {
  move: '이동',
  meal: '식사',
  party: '연회',
  tour: '투어',
  education: '교육',
  room: '객실',
  etc: '기타',
}

// SVG 아이콘 — 공통코드 SCHEDULE_TYPE 매핑 (@repo/icons)
const SCHEDULE_TAG_ICONS: Record<ScheduleTagType, React.FC<SvgProps>> = {
  move: ScheduleTypeMv,
  meal: ScheduleTypeMl,
  party: ScheduleTypeBq,
  tour: ScheduleTypeTr,
  education: ScheduleTypeEd,
  room: ScheduleTypeRm,
  etc: ScheduleTypeEt,
}

export interface ScheduleTagProps {
  type: ScheduleTagType
  className?: string
}

const TAG_ICON_SIZE = 16

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const ScheduleTag = ({
  type,
  className,
}: ScheduleTagProps) => {
  const safeType =
    type != null && Object.prototype.hasOwnProperty.call(SCHEDULE_TAG_ICONS, type)
      ? type
      : ('etc' as const)
  const IconComponent = SCHEDULE_TAG_ICONS[safeType]

  return (
    <View
      className={cn(
        'self-start flex-row items-center gap-1 rounded-full px-3 py-1 border border-input bg-white',
        className,
      )}
    >
      <IconComponent width={TAG_ICON_SIZE} height={TAG_ICON_SIZE} />
      <Text variant="m-12" className="text-gray-3">
        {SCHEDULE_TAG_TEXT[safeType]}
      </Text>
    </View>
  )
}

ScheduleTag.displayName = 'ScheduleTag'
