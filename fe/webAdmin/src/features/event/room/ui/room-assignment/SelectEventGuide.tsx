/**
 * 행사 미선택 시 — 객실 배정 진입 전 안내
 * (스펙: 행사 선택 → 이후 객실 배정 플로우)
 */
export const RoomAssignmentSelectEventGuide = () => {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 rounded-xl bg-muted"
      role="status"
      aria-live="polite"
    >
      <img
        src="/images/common/icon_empty_event2.svg"
        alt="event-empty"
      />
      <p className="text-body-2 text-gray-2">객실을 등록할 행사와 일정을 선택해주세요.</p>
    </div>
  )
}

RoomAssignmentSelectEventGuide.displayName = 'RoomAssignmentSelectEventGuide'
