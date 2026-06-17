import type { LoginClientItem } from '@repo/api/auth'

import { ClientCard } from './ClientCard'

/**
 * 가입 회사(client) 목록 (Read-only 표시 + 선택 이벤트만 부모에 전달)
 * FSD: entities는 데이터 표시·이벤트 알림만, 액션 로직은 features 에서 처리
 */
interface JoinedClientListProps {
  clients: LoginClientItem[]
  onSelectClient?: (clientNo: number) => void
  isSelecting?: boolean
  selectedClientNo?: number | null
}

export const JoinedClientList = ({
  clients,
  onSelectClient,
  isSelecting = false,
  selectedClientNo = null,
}: JoinedClientListProps) => {
  return (
    <>
      <h2 className="text-title-6 mb-4">가입 조직</h2>
      <div className="flex flex-col gap-4">
        {clients.length > 0 ? (
          clients.map((client) => (
            <ClientCard
              key={client.clientNo}
              clientName={client.clientName}
              orgnzName={client.orgnzName}
              badge={client.userRole}
              badgeLabel={client.userRoleName}
              isInvite={false}
              onSelect={onSelectClient ? () => onSelectClient(client.clientNo) : undefined}
              disabled={isSelecting || selectedClientNo === client.clientNo}
            />
          ))
        ) : (
          <div className="bg-disabled p-7 text-body-1 text-gray-1 text-center rounded-lg">
            선택할 회사가 없습니다.
          </div>
        )}
      </div>
    </>
  )
}

JoinedClientList.displayName = 'JoinedClientList'
