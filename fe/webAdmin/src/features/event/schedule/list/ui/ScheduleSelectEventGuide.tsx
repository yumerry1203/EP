/**
 * 일정관리 화면 — 행사 미선택 안내
 * (부모: `flex` + `min-h-0` 컨테이너에서 `flex-1`로 남은 높이 채움)
 */
export const ScheduleSelectEventGuide = () => {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 rounded-xl bg-muted"
      role="status"
      aria-live="polite"
    >
      <img
        src="/images/common/icon_empty_event2.svg"
        alt="행사 미선택"
      />
      <p className="text-body-2 text-gray-2">일정 관리를 하려면 행사 선택 후 이용해주세요.</p>
    </div>
  )
}

ScheduleSelectEventGuide.displayName = 'ScheduleSelectEventGuide'
