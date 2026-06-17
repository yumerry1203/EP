import { useState } from 'react'
import { useFieldArray,type UseFormReturn } from 'react-hook-form'

import {
  type BlockResolvedState,
  createEmptyBlockFormValues,
  emptyBlockResolved,
  type OptionScheduleItemFormValues,
} from '@/features/event/schedule/option-schedule/optionScheduleItemFormModel'

/**
 * 옵션일정 아이템 폼의 장소 블록(useFieldArray) + 블록별 좌표 resolved 상태 관리.
 * Add(등록)·Edit(수정) 모달이 공유한다. 추가/삭제 시 fields 와 resolvedStates 를 함께 동기화한다.
 */
export const useOptionScheduleItemBlocks = (
  form: UseFormReturn<OptionScheduleItemFormValues>,
) => {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'blocks' })
  const [resolvedStates, setResolvedStates] = useState<BlockResolvedState[]>([emptyBlockResolved()])

  const watchedBlocks = form.watch('blocks')

  const addBlock = () => {
    append(createEmptyBlockFormValues())
    setResolvedStates((prev) => [...prev, emptyBlockResolved()])
  }

  const removeBlock = (index: number) => {
    if (fields.length <= 1) return
    remove(index)
    setResolvedStates((prev) => prev.filter((_, i) => i !== index))
  }

  return { fields, watchedBlocks, resolvedStates, setResolvedStates, addBlock, removeBlock }
}
