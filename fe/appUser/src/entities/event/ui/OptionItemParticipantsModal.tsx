import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import type { EventOptionScheduleSetListItemItem } from '@repo/api/schedule'
import * as React from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { useGetOptionScheduleParticipants } from '@/entities/event/useGetOptionScheduleParticipants'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Badge } from '@/shared/ui/badge'
import { Text } from '@/shared/ui/text'

import { OptionItemParticipantsModalSkeleton } from './OptionItemParticipantsModalSkeleton'

interface Props {
  open: boolean
  onClose: () => void
  /** 옵션 아이템 (옵션 N 배지 인덱스 + 참가자 조회 키) */
  item: EventOptionScheduleSetListItemItem | null
  /** 카드에서의 옵션 번호 (1-based) */
  itemIndex: number
}

/**
 * 옵션 아이템 인원 정보 팝업 (Figma 10323-154430).
 *
 * 옵션일정 보기 페이지에서 카드의 "인원 N명 >" 클릭 시 표시.
 * - 헤더: X 닫기 + "인원 정보"
 * - 본문: 옵션 N 배지 + itemName + divider + "참가자 / N명" + 이름 카드 리스트
 *
 * iOS RN <Modal> 은 루트 SafeAreaProvider context 가 전파되지 않아
 * 내부 SafeAreaView 가 inset 0 을 반환(헤더가 상태바와 겹침).
 * Modal 내부에 SafeAreaProvider 를 다시 마운트해 inset 을 복원한다.
 *
 * 참가자(응답자) 명단은 `useGetOptionScheduleParticipants`(getEventOptionScheduleParticipantRegisteredList)로 self-fetch.
 */
export const OptionItemParticipantsModal = ({ open, onClose, item, itemIndex }: Props) => {
  const { participants, isLoading } = useGetOptionScheduleParticipants(
    item?.optionScheduleItemNo,
    open
  )
  const { sw } = useDesignScale()
  if (!item) return null

  return (
    <Modal visible={open} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
          {/* 헤더 */}
          <View className="h-14 flex-row items-center gap-4 px-6">
            <Pressable
              onPress={onClose}
              accessibilityLabel="닫기"
              accessibilityRole="button"
              className="h-6 w-6 items-center justify-center"
            >
              <IconCancelBlack width={24} height={24} />
            </Pressable>
            <Text variant="m-3" className="flex-1 text-foreground">
              인원 정보
            </Text>
          </View>
          {isLoading ? (
            <OptionItemParticipantsModalSkeleton />
          ) : (
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              {/* 옵션 배지 + itemName */}
              <View className="px-6 pb-5 pt-2">
                <Badge variant="primary" className="self-start">
                  {`옵션 ${itemIndex + 1}`}
                </Badge>
                <Text variant="title-4" className="mt-3 text-foreground">
                  {item.itemName}
                </Text>
              </View>

              {/* divider */}
              <View className="h-px bg-disabled" />

              {/* 참가자 헤더 */}
              <View className="flex-row items-center justify-between px-6 pb-4 pt-5">
                <Text variant="m-6" className="text-foreground">
                  참가자
                </Text>
                <Text variant="m-6" className="text-primary">
                  {participants.length}명
                </Text>
              </View>

              {/* 참가자 카드 리스트 */}
              <View className="gap-3 px-6 pb-8">
                {participants.length === 0 ? (
                  <View className="items-center py-10">
                    <Text variant="m-9" className="text-gray-1">
                      참가자가 없습니다.
                    </Text>
                  </View>
                ) : (
                  // @todo API 연동 시 participants 를 { userNo: number; name: string }[] 으로 교체하고 key={String(p.userNo)} 사용
                  participants.map((name, idx) => (
                    <View
                      key={`participant-${idx}_${name}`}
                      style={{ height: sw(72) }}
                      className="justify-center rounded-lg border border-input bg-background px-5"
                    >
                      <Text variant="m-8" className="text-foreground" numberOfLines={2}>
                        {name}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  )
}

OptionItemParticipantsModal.displayName = 'OptionItemParticipantsModal'
