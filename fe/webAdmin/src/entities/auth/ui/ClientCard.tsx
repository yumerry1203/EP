import type { BadgeVariant } from '@/shared/ui/badge'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'

/**
 * 회사(client) 카드 컴포넌트 (Read-only)
 *
 * - entities 레이어: read-only 표시 + 콜백 prop 위임 (§10 anti-pattern 준수 — useAlert·useMutation 금지)
 * - confirm 다이얼로그·mutation 등 비즈니스 로직은 features/auth/useSelectClientHandlers 담당
 * - badge: 공통코드 ROLE codeId (O/R/A/U/P). 한글 표기는 userRoleName(badgeLabel)
 */
interface ClientCardProps {
  clientName: string
  orgnzName?: string
  /** 공통코드 ROLE codeId (O/R/A/U/P) */
  badge: string
  /** 초대 유효기간 (가입 건만, 표시 생략) 또는 초대 토큰 만료일시 (초대 건만) */
  date?: string
  isInvite: boolean
  onSelect?: () => void
  disabled?: boolean
  onAccept?: () => void | Promise<void>
  onReject?: () => void | Promise<void>
  /** 역할 한글 라벨 (서버 userRoleName, 미전달 시 badge 코드 그대로 표시) */
  badgeLabel?: string
}

/** 서버 userRole — 공통코드 ROLE codeId(O/R/A/U/P)만 처리 */
const getBadgeVariant = (code: string): BadgeVariant => {
  const k = code?.toUpperCase() ?? ''
  switch (k) {
    case 'O':
    case 'R':
      return 'greenDeep'
    case 'A':
      return 'greenLight'
    case 'P':
      return 'blueLight'
    case 'U':
      return 'default'
    default:
      return 'default'
  }
}

const isAppOnlyUserRole = (code: string): boolean =>
  code?.toUpperCase() === 'U'

export const ClientCard = ({
  clientName,
  orgnzName,
  badge,
  date,
  isInvite,
  onSelect,
  disabled,
  onAccept,
  onReject,
  badgeLabel,
}: ClientCardProps) => {
  return (
    <div className="border-2 border-input rounded-lg bg-white hover:border-primary-gradient">
      <div className="p-7 rounded-lg hover:bg-primary-10">
        <div className="flex justify-between items-center">
          <p className="text-body-4 text-gray-3">{clientName}</p>
          <Badge variant={getBadgeVariant(badge)}>{badgeLabel ?? badge}</Badge>
        </div>
        <div className="text-body-1 mt-1">{orgnzName ?? ''}</div>
        {isInvite && (
          <div className="text-body-4 text-gray-1 mt-3">
            유효기간
            <span className="text-primary ml-3">{date ?? ''}</span>
          </div>
        )}
        {isInvite ? (
          <div className="flex justify-between gap-2 mt-6">
            <Button
              type="button"
              variant="common"
              size="default"
              className="flex-1"
              onClick={onReject}
            >
              초대 거절
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="default"
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary-80"
              onClick={onAccept}
            >
              초대 수락
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="common"
            size="default"
            className="w-full mt-6"
            onClick={onSelect}
            disabled={disabled}
          >
            {isAppOnlyUserRole(badge) ? 'APP 이동' : '어드민 접속'}
          </Button>
        )}
      </div>
    </div>
  )
}

ClientCard.displayName = 'ClientCard'
