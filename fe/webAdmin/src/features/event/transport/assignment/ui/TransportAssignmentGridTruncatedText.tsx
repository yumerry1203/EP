import { cn } from '@/shared/lib/utils'

type Props = {
  text: string
  className?: string
}

/**
 * 배정 모달 그리드의 truncate 텍스트 셀.
 * 가상화 + 다컬럼 환경에서 cell 당 Radix Tooltip 트리(Trigger/Content/Portal/...)를 두면
 * 스크롤 중 mount/unmount 비용이 크므로 native `title` attribute 로 대체한다.
 * (cell 한 줄에 span 1개만 남음 — UX 는 OS 기본 tooltip)
 */
export const TransportAssignmentGridTruncatedText = ({ text, className }: Props) => {
  const s = text ?? ''
  if (s.length === 0) {
    return <span className={cn('text-body-5 text-gray-4', className)}>-</span>
  }
  return (
    <span
      title={s}
      className={cn(
        'block w-full min-w-0 max-w-full cursor-default overflow-hidden overflow-clip text-ellipsis whitespace-nowrap',
        className,
      )}
    >
      {s}
    </span>
  )
}

TransportAssignmentGridTruncatedText.displayName = 'TransportAssignmentGridTruncatedText'
