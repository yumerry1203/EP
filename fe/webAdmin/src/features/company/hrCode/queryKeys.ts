import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { HRCODE_QUERY_KEY_PREFIX } from '@/entities/company/hrCode/useHrCodeList'

export const hrCodeKeys = {
  all: HRCODE_QUERY_KEY_PREFIX,
} as const

export const useInvalidateHrCode = () => {
  const qc = useQueryClient()
  return useCallback(
    () => qc.invalidateQueries({ queryKey: HRCODE_QUERY_KEY_PREFIX }),
    [qc],
  )
}
