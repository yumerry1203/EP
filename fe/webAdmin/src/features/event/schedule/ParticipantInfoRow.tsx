import { isUnlimitedOptionItemMaxParticipantCount } from '@/features/event/schedule/option-schedule/optionScheduleItemFormModel'
import { cn } from '@/shared/lib/utils'

/** 접수 대상자·참가자 정보 한 줄 — 인원 행 UI용 props */
export type ParticipantInfoRowProps = {
  participantsCount: number
  /** 행사(또는 접수) 전체 인원 — 총원 비교·툴팁 등에 사용 (선택) */
  totalParticipantCount?: number
  /** true: 「참가자 정보」, false: 「접수 대상자」 */
  isParticipantInfo: boolean
  /** 전체 대상자 여부(allTargetYn='Y') — true이면 count 대신 '전체' 표시, 0명이어도 클릭 가능 */
  isAllTarget?: boolean
}

export type ParticipantInfoRowComponentProps = ParticipantInfoRowProps & {
  onRecipientInfoClick?: () => void
}

export const ParticipantInfoRow = ({
  onRecipientInfoClick,
  participantsCount,
  totalParticipantCount,
  isParticipantInfo,
  isAllTarget = false,
}: ParticipantInfoRowComponentProps) => {
  const isUnlimited =
    totalParticipantCount != null && isUnlimitedOptionItemMaxParticipantCount(totalParticipantCount)
  const showMaxCount = totalParticipantCount != null
  const displayMax =
    totalParticipantCount == null || isUnlimited
      ? undefined
      : totalParticipantCount
  // API/초기값 누락 대비: 등록·참가 인원은 0 이상으로 표시(0명 노출)
  const displayCount = (() => {
    const n = Number(participantsCount)
    return Number.isFinite(n) && n >= 0 ? n : 0
  })()
  // 접수 대상자 행: 전체 대상(isAllTarget='Y')은 '전체' 표시 + 클릭 불가(별도 등록 대상 없음 → 정보 모달 진입 시 오류).
  // 일부 대상은 등록 인원 > 0 일 때만 클릭해 접수 대상자 정보 모달을 연다.
  const recipientClickable = !isAllTarget && displayCount > 0

  const countUi = isParticipantInfo ? (
    <span className="inline-flex items-baseline text-body-5 text-gray-3">
      <button
        type="button"
        disabled={displayCount <= 0}
        className={cn(
          'inline border-0 bg-transparent p-0 font-inherit',
          displayCount > 0 && 'cursor-pointer'
        )}
        title={showMaxCount && !isUnlimited ? `전체 ${displayMax}명` : isUnlimited ? '정원 제한 없음' : undefined}
        onClick={() => onRecipientInfoClick?.()}
      >
        <span
          className={cn(
            'text-body-3',
            displayCount > 0 &&
              'text-primary-100 underline underline-offset-2'
          )}
        >
          {displayCount}
        </span>
      </button>
      {showMaxCount && !isUnlimited && <span>{` / ${displayMax}`}</span>}
      <span>명</span>
    </span>
  ) : isAllTarget ? (
    <span className="text-body-3 text-gray-3">전체</span>
  ) : (
    <span
      className={cn(
        'text-body-5 text-gray-3',
        recipientClickable && 'cursor-pointer'
      )}
      title={showMaxCount && !isUnlimited ? `전체 ${displayMax}명` : isUnlimited ? '정원 제한 없음' : undefined}
      role={recipientClickable ? 'button' : undefined}
      tabIndex={recipientClickable ? 0 : undefined}
      onClick={() => {
        if (recipientClickable) onRecipientInfoClick?.()
      }}
      onKeyDown={(e) => {
        if (recipientClickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onRecipientInfoClick?.()
        }
      }}
    >
      <span
        className={cn(
          'text-body-3',
          recipientClickable &&
            'text-primary-100 underline underline-offset-2'
        )}
      >
        {displayCount}
      </span>
      {showMaxCount && !isUnlimited && displayMax != null ? ` / ${displayMax}` : ''}명
    </span>
  )

  return (
    <div
      className="flex items-center"
      data-total-participant-count={
        showMaxCount
          ? String(isUnlimited ? 0 : (totalParticipantCount ?? ''))
          : undefined
      }
    >
      <img
        src="/images/common/icon_participants.svg"
        alt="사람"
        className="mr-2 h-4 w-4"
      />
      <span className="mr-3 text-body-4 text-gray-3">
        {isParticipantInfo ? '참가자 정보' : '접수 대상자'}
      </span>
      {countUi}
    </div>
  )
}
ParticipantInfoRow.displayName = 'ParticipantInfoRow'
