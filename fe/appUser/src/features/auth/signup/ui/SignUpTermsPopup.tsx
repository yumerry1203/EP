import { ActivityIndicator, Pressable, View } from 'react-native'

import { TermsDetailModal } from '@/features/auth/ui/TermsDetailModal'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { Checkbox } from '@/shared/ui/checkbox'
import { Text } from '@/shared/ui/text'

import { useSignUpTermsPopup } from '../useSignUpTermsPopup'

export interface SignUpTermsPopupProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 동의 후 진행하기 클릭 시 (SMS 발송 후 호출) */
  onConfirm: () => void | Promise<void>
  /** 진행 중 여부 (버튼 비활성) */
  isSubmitting?: boolean
}

/**
 * 회원가입 약관동의 팝업 (half bottom sheet)
 * - 서버에서 약관 목록 동적 로드
 * - 전체 동의 / 필수 항목 체크
 * - "보기" 클릭 → 약관 전문 팝업
 * - 동의 후 진행하기 클릭 시 onConfirm
 */
export const SignUpTermsPopup = ({
  open,
  onOpenChange,
  onConfirm,
  isSubmitting = false,
}: SignUpTermsPopupProps) => {
  const {
    termsList,
    isLoadingTerms,
    checkedSet,
    allChecked,
    allRequiredChecked,
    handleAgreeAllChange,
    handleItemChange,
    handleViewDetail,
    handleConfirm,
    detailOpen,
    setDetailOpen,
    detailTitle,
    detailContent,
  } = useSignUpTermsPopup(open, onConfirm, onOpenChange)

  return (
    <>
      <AppBottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title="약관 동의"
        showClose={false}
        dismissible={false}
        hideHandle
        dynamicSizing
        confirmText={isSubmitting ? '처리 중…' : '동의 후 진행하기'}
        confirmDisabled={!allRequiredChecked || isSubmitting}
        onConfirm={() => handleConfirm(isSubmitting)}
      >
        {isLoadingTerms ? (
          <View className="items-center py-10">
            <ActivityIndicator size="large" />
          </View>
        ) : (
          <View className="flex-col px-6 pb-6">
            {/* 전체 동의 */}
            <Pressable
              onPress={() => handleAgreeAllChange(!allChecked)}
              className="flex-row items-center gap-3 bg-disabled h-14 px-6 mb-4 rounded-md"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: allChecked }}
              accessibilityLabel="전체 동의"
            >
              <Checkbox
                checked={allChecked}
                onValueChange={handleAgreeAllChange}
                accessibilityLabel="전체 동의"
              />
              <Text variant="m-7" className="text-foreground">
                전체 동의합니다.
              </Text>
            </Pressable>

            {/* 개별 항목 */}
            <View className="flex-col gap-6 px-6">
              {termsList.map((item) => (
                <Pressable
                  key={item.termsNo}
                  onPress={() => handleItemChange(item.termsNo, !checkedSet.has(item.termsNo))}
                  className="flex-row items-center gap-3"
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: checkedSet.has(item.termsNo) }}
                  accessibilityLabel={item.termsTitle}
                >
                  <Checkbox
                    checked={checkedSet.has(item.termsNo)}
                    onValueChange={(checked) => handleItemChange(item.termsNo, checked)}
                    accessibilityLabel={item.termsTitle}
                  />
                  <Text variant="body-5" className="flex-1 text-gray-3">
                    {item.termsTitle}
                  </Text>
                  {item.contentYn === 'Y' && (
                    <Pressable
                      onPress={() => void handleViewDetail(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.termsTitle} 보기`}
                      className="ml-auto"
                    >
                      <Text variant="body-4" className="text-gray-2 underline">
                        보기
                      </Text>
                    </Pressable>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </AppBottomSheet>

      {/* 약관 상세 — TermsDetailScreen 을 풀스크린 Modal 로 표시 */}
      <TermsDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailTitle}
        htmlContent={detailContent}
      />
    </>
  )
}

SignUpTermsPopup.displayName = 'SignUpTermsPopup'
