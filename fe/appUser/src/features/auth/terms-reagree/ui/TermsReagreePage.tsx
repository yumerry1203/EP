import { useState } from 'react'
import { ActivityIndicator, View } from 'react-native'

import { TermsDetailModal } from '@/features/auth/ui/TermsDetailModal'
import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { colors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import type { ReagreeTermRow } from '../useReagreeTermsDetails'
import { useTermsReagreeForm } from '../useTermsReagreeForm'
import { TermsReagreeItemCard } from './TermsReagreeItemCard'

/**
 * 약관 재동의 페이지 (RN)
 *
 * 진입 트리거: `applyAppLoginStepResult` 가 `stepData.termsReagreeRequired === true` 시
 *   `useAuthFlowStore.setPendingReagreeTermsList(reagreeTermsList)` 후 이 라우트로 replace.
 *
 * @todo 기획·디자인 confirm 후 보강:
 *   1. 거부 UX — 현재 하드웨어/스와이프 백 처리 없음.
 *      (a) 강제 로그아웃 vs (b) 로그인 화면 복귀 vs (c) Alert 후 머무름 중 결정 필요.
 *      webAdmin 은 별도 처리 없이 화면에 머무름 (재동의 외엔 진입 불가).
 *   2. `pendingEventList` 처리 — 현재 본 화면은 약관만 다룸. 대기 행사는 별도 처리 필요.
 *      (자동 모달 / `/(app)/myinfo/pending-events` redirect / 토스트 중 결정 필요)
 *   3. RN 풀스크린 헤더(뒤로가기 없음)·텍스트 카피·아이콘은 디자인 확정 후 보강
 */
export const TermsReagreePage = () => {
  const {
    termsRows,
    isPending,
    isError,
    missingPending,
    emptyPending,
    checkedByTermsNo,
    setTermChecked,
    allRequiredChecked,
    handleSubmit,
    isAgreePending,
  } = useTermsReagreeForm()

  const [detailRow, setDetailRow] = useState<ReagreeTermRow | null>(null)

  if (missingPending) {
    return (
      <CenterMessage>
        재동의할 약관 정보가 없습니다.{'\n'}로그인 과정에서 안내를 받은 뒤 다시 시도해 주세요.
      </CenterMessage>
    )
  }

  if (emptyPending) {
    return <CenterMessage>재동의가 필요한 약관이 없습니다.</CenterMessage>
  }

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (isError || !termsRows) {
    return <CenterMessage>약관 정보를 불러오는데 실패했습니다.</CenterMessage>
  }

  return (
    <>
      <BottomButtonLayout
        button={
          <Button
            size="lg"
            className="w-full"
            disabled={!allRequiredChecked || isAgreePending}
            loading={isAgreePending}
            onPress={() => void handleSubmit()}
          >
            선택한 약관에 동의하고 계속하기
          </Button>
        }
      >
        <View className="gap-4 px-6 pt-4 pb-6 bg-background">
          <View className="gap-2 mb-4">
            <Text variant="m-1" className="text-foreground">
              약관 재동의가 필요해요
            </Text>
            <Text variant="m-8" className="text-gray-2">
              서비스 이용을 위해 아래 약관에 다시 동의해 주세요.
            </Text>
          </View>

          <View className="gap-4">
            {termsRows.map((term) => (
              <TermsReagreeItemCard
                key={term.termsNo}
                term={term}
                checked={checkedByTermsNo[term.termsNo] === true}
                onCheckedChange={(v) => setTermChecked(term.termsNo, v)}
                onViewContent={() => setDetailRow(term)}
              />
            ))}
          </View>

          <Text variant="m-11" className="text-gray-2 text-center mt-4">
            필수 약관에 모두 동의한 뒤,{'\n'}선택 항목은 필요 시에만 체크해 주세요.
          </Text>
        </View>
      </BottomButtonLayout>

      <TermsDetailModal
        open={detailRow !== null}
        onClose={() => setDetailRow(null)}
        title={detailRow?.termsName ?? ''}
        htmlContent={detailRow?.content ?? ''}
      />
    </>
  )
}

TermsReagreePage.displayName = 'TermsReagreePage'

const CenterMessage = ({ children }: { children: React.ReactNode }) => (
  <View className="flex-1 items-center justify-center bg-background px-6">
    <Text variant="m-8" className="text-gray-2 text-center">
      {children}
    </Text>
  </View>
)
CenterMessage.displayName = 'CenterMessage'
