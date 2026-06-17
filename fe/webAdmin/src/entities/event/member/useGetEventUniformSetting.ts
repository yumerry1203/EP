import { getEventUniformSetting } from '@repo/api/event-participant'
import { useQuery } from '@tanstack/react-query'

export const UNIFORM_SETTING_QUERY_KEY_PREFIX = ['eventParticipant', 'uniformSetting'] as const
export const UNIFORM_SETTING_QUERY_KEY = (eventCode: string | null | undefined) =>
  [...UNIFORM_SETTING_QUERY_KEY_PREFIX, eventCode] as const

/**
 * 행사 단체복 설정 조회
 * POST .../event/uniform/admin/getEventUniformSetting (`@repo/api/event-participant`)
 */
export const useGetEventUniformSetting = (eventCode: string | null | undefined) => {
  return useQuery({
    queryKey: UNIFORM_SETTING_QUERY_KEY(eventCode),
    queryFn: () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return getEventUniformSetting(eventCode)
    },
    enabled: !!eventCode,
  })
}
