import { useCallback, useState } from 'react'

export const useScheduleListSelection = () => {
  const [selectedByDate, setSelectedByDate] = useState<Record<string, Set<string>>>({})

  const toggleSchedule = useCallback((dateId: string, scheduleId: string) => {
    setSelectedByDate((prev) => {
      const next = new Set(prev[dateId] ?? [])
      if (next.has(scheduleId)) next.delete(scheduleId)
      else next.add(scheduleId)
      return { ...prev, [dateId]: next }
    })
  }, [])

  return { selectedByDate, setSelectedByDate, toggleSchedule }
}
