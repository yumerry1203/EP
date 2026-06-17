import { useCallback, useState } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * 조직명 저장 플로우 (빈값 검증 + onSave 위임 + 성공 콜백)
 * 에러 alert 는 onSave 의 useMutation MutationCache.onError 전역 핸들러가 처리한다.
 */
export const useGroupNameSave = (
  onSave: ((orgnzName: string) => Promise<void>) | undefined,
  onSuccess?: () => void
) => {
  const [saving, setSaving] = useState(false)
  const { alert } = useAlert()

  const handleConfirm = useCallback(
    async (editedOrgnzName: string) => {
      const nameToSave = editedOrgnzName.trim()
      if (!nameToSave) {
        await alert.error(MSG.group.nameRequired)
        return
      }
      if (!onSave) {
        onSuccess?.()
        return
      }
      setSaving(true)
      try {
        await onSave(nameToSave)
        onSuccess?.()
      } catch {
        // 에러 alert 는 MutationCache.onError 전역 핸들러가 처리
      } finally {
        setSaving(false)
      }
    },
    [onSave, onSuccess, alert]
  )

  return { handleConfirm, saving }
}
