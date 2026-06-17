import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { InvitedClientList } from '@/entities/auth/ui/InvitedClientList'
import { JoinedClientList } from '@/entities/auth/ui/JoinedClientList'
import { Button } from '@/shared/ui/button'

import { useSelectClientHandlers } from '../useSelectClientHandlers'/**
 * 회사 선택(Step 2) 화면 본문
 *
 * - 데이터 소스: `useAuthStore.pendingClientList` (Step 2 로그인 응답에서 저장됨)
 * - `inviteStatus === 'W'` → 초대 목록, 그 외 → 가입 목록
 * - 비즈니스 로직은 `useSelectClientHandlers` 에 위임 (entities UI는 read-only)
 * - 역할 라벨: 서버 `LoginClientItem.userRoleName` 직접 사용 (pre-auth 환경, 공통코드 store 미적재)
 */
export const SelectClientContent = () => {
  const navigate = useNavigate()
  const clientList = useAuthStore((s) => s.pendingClientList)
  const clearAuth = useAuthStore((s) => s.clearAuth)

  const {
    handleSelect,
    handleAcceptInvite,
    handleDeclineInvite,
    isSelectPending,
    selectedClientNo,
  } = useSelectClientHandlers()

  const { joinedList, invitedList } = useMemo(() => {
    const list = clientList ?? []
    return {
      joinedList: list.filter((c) => c.inviteStatus !== 'W'),
      invitedList: list.filter((c) => c.inviteStatus === 'W'),
    }
  }, [clientList])

  const handleBack = () => {
    clearAuth()
    navigate({ to: '/' })
  }

  if (!clientList || clientList.length === 0) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center w-full gap-4">
        <p className="text-body-2 text-gray-2">회사 목록을 불러올 수 없습니다.</p>
        <Button variant="secondary" size="default" onClick={handleBack}>
          로그인으로 돌아가기
        </Button>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col justify-center w-full max-w-[400px] mx-auto py-20">
      <h1 className="text-title-3 mb-2 text-center">조직 선택</h1>
      <p className="text-body-2 text-gray-2 mb-10 text-center">접속할 조직을 선택해 주세요.</p>

      <JoinedClientList
        clients={joinedList}
        onSelectClient={handleSelect}
        isSelecting={isSelectPending}
        selectedClientNo={selectedClientNo}
      />

      <InvitedClientList
        invitedList={invitedList}
        onAccept={handleAcceptInvite}
        onDecline={handleDeclineInvite}
      />
    </div>
  )
}

SelectClientContent.displayName = 'SelectClientContent'
