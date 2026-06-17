import type { LoginClientItem } from '@repo/api/auth'

import { formatDate } from '@/shared/lib/format'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'

import { ClientCard } from './ClientCard'

/**
 * 초대된 회사(client) 목록 (Read-only 표시 + 수락/거절 이벤트만 부모에 전달)
 * FSD: entities는 데이터 표시·이벤트 알림만, 액션 로직은 features 에서 처리
 */
interface InvitedClientListProps {
  invitedList: LoginClientItem[]
  onAccept?: (inv: LoginClientItem) => void | Promise<void>
  onDecline?: (inv: LoginClientItem) => void | Promise<void>
}

export const InvitedClientList = ({
  invitedList,
  onAccept,
  onDecline,
}: InvitedClientListProps) => {
  return (
    <>
      <h2 className="flex items-center text-title-6 mt-8 mb-4">
        초대된 조직
        <Tooltip className="ml-1">
          <TooltipContent side="bottom" align="start">
            <ul className="list-inside list-disc space-y-1">
              <li>
                초대 유효기간 내 조직 초대에 응답해 주세요.
              </li>
              <li>
                초대 거절 또는 초대 응답 기간이 만료된 경우, 조직 리스트에서 삭제됩니다.
              </li>
              <li>
                재초대는 조직 관리자에게 요청해 주세요.
              </li>
            </ul>
          </TooltipContent>
        </Tooltip>
      </h2>
      <div className="flex flex-col gap-4">
        {invitedList.length > 0 ? (
          invitedList.map((inv) => (
            <ClientCard
              key={inv.userInviteNo ?? inv.clientNo}
              clientName={inv.clientName}
              orgnzName={inv.orgnzName}
              badge={inv.userRole}
              badgeLabel={inv.userRoleName}
              date={formatDate.format(inv.tokenExpireDate, 'yyyy.MM.dd')}
              isInvite
              onAccept={onAccept ? () => onAccept(inv) : undefined}
              onReject={onDecline ? () => onDecline(inv) : undefined}
            />
          ))
        ) : (
          <div className="bg-disabled flex flex-col items-center justify-center gap-4 p-7 rounded-lg">
            <img
              src="/images/common/icon_empty_event.svg"
              alt=""
              className="w-20 h-20"
            />
            <p className="text-body-1 text-gray-1 text-center">초대 받은 조직이 없습니다.</p>
          </div>
        )}
      </div>
    </>
  )
}

InvitedClientList.displayName = 'InvitedClientList'
