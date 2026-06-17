import IconEmail2 from '@assets/images/common/icon_email2.svg'
import IconEmail3 from '@assets/images/common/icon_email3.svg'
import IconInvite from '@assets/images/common/icon_invite.svg'
import * as React from 'react'
import { View } from 'react-native'

import type { AttendanceStatus } from '@/features/event/types'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

interface AttendanceResponseCardProps {
  name: string
  status: AttendanceStatus
  /** 마감일 라벨 (예: "2/6(금)") — 서버 응답에서 전달 */
  deadlineLabel?: string
  /** 참가 수락 mutation 진행 중 — "참가할게요" 및 "참가로 변경할게요" 버튼에 적용 */
  loadingAccept?: boolean
  /** 참가 거절 mutation 진행 중 — "불참합니다" 및 "불참으로 변경할게요" 버튼에 적용 */
  loadingDecline?: boolean
  onAccept?: () => void
  onDecline?: () => void
  onChange?: () => void
}

export const AttendanceResponseCard = ({
  name,
  status,
  deadlineLabel,
  loadingAccept = false,
  loadingDecline = false,
  onAccept,
  onDecline,
  onChange,
}: AttendanceResponseCardProps) => {
  const isPending = status === 'pending'
  const isAccepted = status === 'accepted'
  const isDeclined = status === 'declined'
  const changeLoading = loadingAccept || loadingDecline

  const getStatusText = (): React.ReactNode => {
    if (isPending) {
      return (
        <Text variant="title-4" className="text-foreground">
          {name}님,{'\n'}
          <Text variant="title-4" className="text-primary">참석 여부</Text>
          <Text variant="title-4">를 선택해주세요</Text>
        </Text>
      )
    }
    if (isAccepted) {
      return (
        <Text variant="title-4" className="text-foreground">
          {name}님,{'\n'}
          <Text variant="title-4" className="text-primary">행사 참석</Text>
          <Text variant="title-4">이 등록되었어요</Text>
        </Text>
      )
    }
    return (
      <Text variant="title-4" className="text-foreground">
        {name}님,{'\n'}
        <Text variant="title-4" className="text-gray-1">행사 불참</Text>
        <Text variant="title-4">으로 등록되었어요</Text>
      </Text>
    )
  }

  const getAttendanceIcon = (): React.ReactNode => {
    if (isPending) return <IconInvite width={104} height={104} />
    if (isAccepted) return <IconEmail2 width={104} height={104} />
    return <IconEmail3 width={104} height={104} />
  }

  return (
    <View
      className={cn(
        'rounded-xl p-6 mt-8 w-full bg-primary-10',
        isDeclined && 'bg-disabled',
      )}
    >
      {/* 텍스트 영역 */}
      {getStatusText()}
      {deadlineLabel && (
        <Text variant="m-10" className="text-gray-2 mt-2">
          {deadlineLabel}까지 참가 상태 변경이 가능해요
        </Text>
      )}

      {/* 아이콘 영역 */}
      <View className="items-center mt-2">
        {getAttendanceIcon()}
      </View>

      {/* 버튼 영역 */}
      {isPending && (
        <View className="flex-row gap-2 mt-5">
          <Button
            onPress={onDecline}
            variant="common"
            size="lg"
            loading={loadingDecline}
            disabled={loadingAccept}
            className="flex-1 h-12"
          >
            불참합니다
          </Button>
          <Button
            onPress={onAccept}
            variant="secondary"
            textClassName="!text-white"
            size="lg"
            loading={loadingAccept}
            disabled={loadingDecline}
            className="flex-1 h-12 bg-primary"
          >
            참가할게요
          </Button>
        </View>
      )}

      {(isAccepted || isDeclined) && (
        <Button
          onPress={onChange}
          variant="secondary"
          textClassName="!text-white"
          size="lg"
          loading={changeLoading}
          className="w-full mt-5 h-12 bg-primary"
        >
          {isAccepted ? '불참으로 변경할게요' : '참가로 변경할게요'}
        </Button>
      )}
    </View>
  )
}

AttendanceResponseCard.displayName = 'AttendanceResponseCard'
