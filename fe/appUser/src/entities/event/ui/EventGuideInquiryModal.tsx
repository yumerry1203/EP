import IconBack from '@assets/images/icons/icon_back.svg'
import { Linking, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { EventStaffContact } from '@/entities/event/types'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { haptic } from '@/shared/lib/haptic'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Text } from '@/shared/ui/text'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  guideBody: string
  contacts: EventStaffContact[]
}

/** 기획서: 운영자 연락처 최대 5개 노출 */
const MAX_CONTACTS = 5
const PHONE_UNSUPPORTED_MESSAGE = '통화 기능을 지원하지 않는 기기입니다.'

const buildTelHref = (raw: string) => {
  const digits = raw.replace(/\D/g, '')
  return digits.length > 0 ? `tel:${digits}` : null
}

/**
 * 행사 안내 + 운영자 연락처 바텀시트 (디자인 정본: Figma 8806:39735)
 * - 헤더 X 버튼·드래그-다운·백드롭 탭으로 닫힘 (확인 버튼 없음)
 * - 안내문 미입력 시 운영자 연락처만 노출 (기획서)
 * - 연락처 카드 탭 → tel: 스킴, 미지원 기기에서는 안내 팝업
 */
export const EventGuideInquiryModal = ({
  open,
  onOpenChange,
  guideBody,
  contacts,
}: Props) => {
  const showAlert = useAlertStore((s) => s.showAlert)
  const insets = useSafeAreaInsets()

  const validContacts = contacts
    .filter((c) => c.contactName?.trim() && c.contactNumber?.trim())
    .slice(0, MAX_CONTACTS)
  const trimmedGuide = guideBody.trim()

  const handlePressContact = (rawNumber: string) => {
    haptic.press()
    const href = buildTelHref(rawNumber)
    if (!href) {
      void showAlert(PHONE_UNSUPPORTED_MESSAGE)
      return
    }
    Linking.canOpenURL(href)
      .then((supported) => {
        if (!supported) {
          void showAlert(PHONE_UNSUPPORTED_MESSAGE)
          return
        }
        return Linking.openURL(href)
      })
      .catch(() => {
        void showAlert(PHONE_UNSUPPORTED_MESSAGE)
      })
  }

  /** confirm 버튼 없는 시트는 footer 패딩 자동 적용이 안 되므로 본문 하단에 safe-area 보강 */
  const bottomPadding = Math.max(insets.bottom, 24)

  return (
    <AppBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="행사 안내"
      dynamicSizing
      hideHandle
    >
      <View className="px-6 gap-6" style={{ paddingBottom: bottomPadding }}>
        {validContacts.length > 0 ? (
          <View className="gap-3">
            <Text variant="m-7" className="text-foreground">
              행사 운영자 연락처
            </Text>
            <View className="gap-2">
              {validContacts.map((c) => (
                <Pressable
                  key={`${c.contactName}-${c.contactNumber}`}
                  onPress={() => handlePressContact(c.contactNumber)}
                  className="flex-row items-center gap-4 px-5 py-4 rounded-md border border-line bg-background"
                  accessibilityRole="button"
                  accessibilityLabel={`${c.contactName} ${c.contactNumber}에게 전화`}
                >
                  <Text
                    variant="m-6"
                    className="text-foreground"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{ width: 120 }}
                  >
                    {c.contactName}
                  </Text>
                  <View className="flex-1 flex-row items-center justify-end gap-2">
                    <Text variant="m-11" className="text-foreground">
                      {c.contactNumber}
                    </Text>
                    <IconBack
                      width={20}
                      height={20}
                      style={{ transform: [{ rotate: '180deg' }] }}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        {trimmedGuide.length > 0 ? (
          <Text variant="m-8" className="text-gray-3">
            {trimmedGuide}
          </Text>
        ) : null}
      </View>
    </AppBottomSheet>
  )
}

EventGuideInquiryModal.displayName = 'EventGuideInquiryModal'
