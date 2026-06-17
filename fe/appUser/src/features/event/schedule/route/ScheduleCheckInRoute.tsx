import { Redirect, useLocalSearchParams } from 'expo-router'
import * as React from 'react'
import { View } from 'react-native'

import { flattenOptionScheduleItemsFromGroups } from '@/entities/event/optionMapper'
import { EventCheckInPage } from '@/entities/event/ui/EventCheckInPage'
import { useEventSchedule, useEventScheduleData } from '@/entities/event/useEventSchedule'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { useIsOperator } from '@/entities/user/useIsOperator'
import { toHref } from '@/shared/lib/router'
import { Text } from '@/shared/ui/text'

/**
 * 인원 체크 라우트 본체 — events·today 미러 라우트 공유.
 *
 * 운영자가 일정 카드 / 일정 상세에서 "인원 N명 >" 클릭 시 진입.
 * 비운영자 딥링크 차단 → /(app)/today 로 Redirect.
 * events·today 동작 동일 — 분기 prop 없음.
 */
export const ScheduleCheckInRoute = () => {
  const { id, detailId } = useLocalSearchParams<{
    id: string
    scheduleId: string
    detailId: string
  }>()

  const { isOperator, isPending: isUserPending } = useIsOperator()

  const { data: event } = useGetEventDetail(id)
  const { data: scheduleItems = [] } = useEventSchedule(id, undefined, event?.eventNo)
  const { data: scheduleData } = useEventScheduleData(id, event?.eventNo)

  const optionDetailItems = React.useMemo(
    () =>
      scheduleData ? flattenOptionScheduleItemsFromGroups(scheduleData.groups, event?.eventNo) : [],
    [scheduleData, event?.eventNo]
  )

  const detail = React.useMemo(() => {
    const allItems = [...scheduleItems, ...optionDetailItems]
    const byId = allItems.find((s) => s.id === detailId)
    if (byId) return byId
    const detailNo = Number(detailId)
    if (Number.isFinite(detailNo) && detailNo > 0) {
      return allItems.find((s) => s.eventScheduleNo === detailNo)
    }
    return undefined
  }, [scheduleItems, optionDetailItems, detailId])

  if (isUserPending) return null
  if (!isOperator) return <Redirect href={toHref('/(app)/today')} />

  if (!detail) {
    return (
      <View className="flex-1 bg-background p-6">
        <Text variant="m-8" className="text-foreground">
          존재하지 않는 일정입니다.
        </Text>
      </View>
    )
  }

  return <EventCheckInPage schedule={detail} />
}

ScheduleCheckInRoute.displayName = 'ScheduleCheckInRoute'
