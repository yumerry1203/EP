import type { HrCode } from '@repo/api/hr-code'
import { type Dispatch, type SetStateAction,useCallback, useEffect, useMemo, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { useHrCodeLists } from '@/entities/company/hrCode/useHrCodeList'
import { type SortableItem, SortableList } from '@/shared/components/sortable-list'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'

import { createNewHrCodeId } from '../hrCodeItemId'
import { useSaveHrCode } from '../useSaveHrCode'

/** 서버가 직급/직책 "없음" sentinel 에 부여하는 고정 codeId (hrCodeController 명세) */
const SENTINEL_CODE_ID = 'N'

const toSortable = (items: HrCode[]): SortableItem[] =>
  [...items]
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((x) => ({
      id: x.codeId,
      value: x.codeName,
      fixed: x.codeId === SENTINEL_CODE_ID,
      ...(x.codeId === SENTINEL_CODE_ID ? { removable: false as const } : {}),
      order: x.sortOrder,
    }))

const addSortableItem = (
  newValue: string,
  setItems: Dispatch<SetStateAction<SortableItem[]>>,
  setNewValue: Dispatch<SetStateAction<string>>
): void => {
  const trimmed = newValue.trim()
  if (!trimmed) return
  const newId = createNewHrCodeId()
  setItems((prev) => {
    const fixedItems = prev.filter((x) => x.fixed)
    const nonFixed = prev.filter((x) => !x.fixed)
    return [...nonFixed, { id: newId, value: trimmed }, ...fixedItems]
  })
  setNewValue('')
}

const isListChanged = (current: SortableItem[], original: SortableItem[]): boolean => {
  if (current.length !== original.length) return true
  return current.some((item, i) => item.id !== original[i].id || item.value !== original[i].value)
}

type HrCodeManageListProps = {
  clientNo?: number
}

export const HrCodeManageList = ({ clientNo: selectedClientNo }: HrCodeManageListProps = {}) => {
  const currentClientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const effectiveClientNo = selectedClientNo ?? currentClientNo
  const requestClientNo = selectedClientNo
  const { data, isLoading } = useHrCodeLists(effectiveClientNo, requestClientNo)
  const officePstnData = useMemo(() => data?.positionList ?? [], [data])
  const officeDutyData = useMemo(() => data?.dutyList ?? [], [data])

  const [positions, setPositions] = useState<SortableItem[]>([])
  const [titles, setTitles] = useState<SortableItem[]>([])
  const [newPosition, setNewPosition] = useState('')
  const [newTitle, setNewTitle] = useState('')

  const { doSave, handleCancel, isPending: isSaving } = useSaveHrCode(effectiveClientNo)


  // 서버 데이터를 SortableItem으로 변환 — officePstnData/officeDutyData가 바뀔 때만 재계산
  const originalPositions = useMemo(() => toSortable(officePstnData), [officePstnData])
  const originalTitles = useMemo(() => toSortable(officeDutyData), [officeDutyData])

  useEffect(() => {
    setPositions(originalPositions)
  }, [originalPositions])

  useEffect(() => {
    setTitles(originalTitles)
  }, [originalTitles])

  const isDirty = useMemo(
    () =>
      isListChanged(positions, originalPositions) ||
      isListChanged(titles, originalTitles) ||
      newPosition.trim() !== '' ||
      newTitle.trim() !== '',
    [positions, titles, originalPositions, originalTitles, newPosition, newTitle]
  )

  const doReset = useCallback(() => {
    setPositions(originalPositions)
    setTitles(originalTitles)
    setNewPosition('')
    setNewTitle('')
  }, [originalPositions, originalTitles])

  const handleAddPosition = useCallback(
    () => addSortableItem(newPosition, setPositions, setNewPosition),
    [newPosition]
  )

  const handleAddTitle = useCallback(
    () => addSortableItem(newTitle, setTitles, setNewTitle),
    [newTitle]
  )

  const handleCancelClick = useCallback(
    () => handleCancel({ isDirty, onReset: doReset }),
    [handleCancel, isDirty, doReset]
  )

  const handleSave = useCallback(async () => {
    await doSave(positions, titles)
  }, [doSave, positions, titles])

  return (
    <div className="space-y-10 pb-20">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-title-1">직급 / 직책 관리</h1>
          <div className="text-body-2 text-gray-3 mt-2">
            조직 내에서 사용하는 직급과 직책을 등록하고 관리할 수 있습니다.
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="common"
            size="lg"
            className="w-[100px]"
            onClick={handleCancelClick}
            disabled={isLoading || isSaving}
          >
            취소
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="w-[100px]"
            onClick={handleSave}
            disabled={isLoading || isSaving}
          >
            {isSaving ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>

      <div className="flex gap-4">
        {/* 직급 영역 (officePstn) */}
        <div className="flex-1 border border-input rounded-xl flex flex-col">
          <div className="flex items-center gap-1 border-b border-input px-6 py-5">
            <span className="text-title-6">직급</span>
            <Tooltip>
              <TooltipContent side="bottom" align="start">
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    기본 제공되는 직급 확인이 가능하며, 추가 버튼을 통해 직
                    <br />급 추가가 가능합니다.
                  </li>
                  <li>
                    사용하지 않는 직급은 우측 삭제 버튼을 클릭하여 삭
                    <br />
                    제할 수 있습니다.
                  </li>
                  <li>좌측 버튼을 이용하여 정렬 순서를 변경할 수 있습니다.</li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="p-6 flex-1">
            {isLoading ? (
              <LoadingSpinner />
            ) : (
              <SortableList
                items={positions}
                size="sm"
                onChange={setPositions}
                placeholder="직급을 입력해 주세요"
                disabled={isSaving}
                fixedItemInputClassName="bg-background"
              />
            )}
          </div>

          <div className="flex gap-4 p-6 border-t border-input">
            <div className="flex-auto">
              <Input
                size="sm"
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value)}
                placeholder="직급을 입력해 주세요."
                onKeyDown={(e) => e.key === 'Enter' && handleAddPosition()}
                disabled={isLoading || isSaving}
              />
            </div>
            <Button
              variant="secondary"
              size="default"
              onClick={handleAddPosition}
              className="w-[100px]"
              disabled={isLoading || isSaving}
            >
              추가
            </Button>
          </div>
        </div>

        {/* 직책 영역 (officeDuty) */}
        <div className="flex-1 border border-input rounded-xl flex flex-col">
          <div className="flex items-center gap-1 border-b border-input px-6 py-5">
            <span className="text-title-6">직책</span>
            <Tooltip>
              <TooltipContent side="bottom" align="start">
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    기본 제공되는 직책 확인이 가능하며, 추가 버튼을 통해 직
                    <br />책 추가가 가능합니다.
                  </li>
                  <li>
                    사용하지 않는 직책은 우측 삭제 버튼을 클릭하여 삭
                    <br />
                    제할 수 있습니다.
                  </li>
                  <li>좌측 버튼을 이용하여 정렬 순서를 변경할 수 있습니다.</li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="p-6 flex-1">
            {isLoading ? (
              <LoadingSpinner />
            ) : (
              <SortableList
                items={titles}
                size="sm"
                onChange={setTitles}
                placeholder="직책을 입력해 주세요"
                disabled={isSaving}
                fixedItemInputClassName="bg-background"

              />
            )}
          </div>

          <div className="flex gap-4 p-6 border-t border-input">
            <div className="flex-auto">
              <Input
                size="sm"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="직책을 입력해 주세요."
                onKeyDown={(e) => e.key === 'Enter' && handleAddTitle()}
                disabled={isLoading || isSaving}
              />
            </div>
            <Button
              variant="secondary"
              size="default"
              onClick={handleAddTitle}
              className="w-[100px]"
              disabled={isLoading || isSaving}
            >
              추가
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

HrCodeManageList.displayName = 'HrCodeManageList'
