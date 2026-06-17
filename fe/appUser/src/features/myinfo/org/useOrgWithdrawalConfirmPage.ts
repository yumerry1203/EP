import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'

import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'

import type { NoticeItem } from '../types'
import { useOrgDetail } from './useOrgList'
import { useWithdrawal } from './useWithdrawal'

const NOTICES: NoticeItem[] = [
  {
    number: 1,
    title: '관리자 승인 후 탈퇴 처리',
    description: '탈퇴는 즉시 완료되지 않고, 조직 대표 또는 관리자 승인 이후 최종 처리됩니다.',
  },
  {
    number: 2,
    title: '탈퇴 신청 후 취소 불가',
    description:
      '탈퇴 요청이 접수되면 스스로 탈퇴 철회가 불가하며 관리자에게 별도로 탈퇴 철회를 요청하셔야 합니다. 탈퇴완료 후에는 계정 복구가 불가합니다.',
  },
  {
    number: 3,
    title: '탈퇴 완료 시 조직 정보에 접근 불가',
    description:
      '탈퇴가 승인되면 기존에 초대받은 행사 정보 조회와 알림 조회 등 모든 기능 이용이 제한됩니다.',
  },
  {
    number: 4,
    title: '다른 조직 계정에는 영향 없음',
    description:
      '여러 조직에 가입된 경우, 탈퇴한 조직만 적용되며 다른 조직 이용에는 변화가 없습니다.',
  },
  {
    number: 5,
    title: '재가입은 관리자의 초대 필요',
    description: '동일 조직에 다시 참가하려면 조직 관리자의 초대가 필요합니다.',
  },
]

/**
 * 조직 탈퇴 신청 확인 페이지 상태 관리 hook
 */
export const useOrgWithdrawalConfirmPage = () => {
  const [isAgreed, setIsAgreed] = useState(false)
  const router = useRouter()
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const showAlert = useAlertStore((s) => s.showAlert)
  const params = useLocalSearchParams<{ organizationId?: string }>()
  const organizationId = params.organizationId

  const { data: organization } = useOrgDetail(organizationId)
  const withdrawal = useWithdrawal()

  const handleAgreementChange = (checked: boolean) => {
    setIsAgreed(checked)
  }

  const handleSubmit = async () => {
    if (!isAgreed) return
    if (!organization || !organizationId) return

    const confirmed = await showConfirm({
      title: `${organization.departmentName}에서 탈퇴하시겠습니까?`,
      description: '신청 후에는 취소가 불가하며, 대표 관리자의 승인 후 탈퇴가 완료됩니다.',
      confirmText: '예',
      cancelText: '아니요',
    })

    if (!confirmed) return

    await withdrawal.mutateAsync(organizationId)

    await showAlert(MSG.org.withdrawalRequestedGuide, MSG.org.withdrawalRequested)

    router.replace(toHref('/(app)/myinfo/settings'))
  }

  return {
    notices: NOTICES,
    isAgreed,
    isSubmitting: withdrawal.isPending,
    handleAgreementChange,
    handleSubmit,
  }
}
