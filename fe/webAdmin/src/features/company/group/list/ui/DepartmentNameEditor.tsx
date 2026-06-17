import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

import { useGroupNameSave } from '../useGroupNameSave'
interface DepartmentNameEditorProps {
  orgnzCode: string
  orgnzName: string
  /** 조직명 저장 시 호출 (API 연동용). 없으면 변경 버튼은 편집 모드만 종료 */
  onSave?: (orgnzName: string) => Promise<void>
}

export const DepartmentNameEditor = ({ orgnzCode, orgnzName, onSave }: DepartmentNameEditorProps) => {
  const [isEdit, setIsEdit] = useState(false)
  const [editedOrgnzName, setEditedOrgnzName] = useState(orgnzName)
  const { handleConfirm, saving } = useGroupNameSave(onSave, () => setIsEdit(false))

  useEffect(() => {
    setEditedOrgnzName(orgnzName)
  }, [orgnzName])

  const toggleEdit = () => setIsEdit((prev) => !prev)

  const onConfirm = () => handleConfirm(editedOrgnzName)

  return (
    <div>
      <div className="flex justify-between items-center gap-4">
        <div className="flex gap-6 items-center min-w-0 flex-1">
          <div className="shrink-0 inline-block px-5 py-2.5 bg-disabled rounded-full text-body-4 text-gray-1">
            조직코드
            <span className="text-gray-3 ml-2">{orgnzCode}</span>
          </div>
          {isEdit ? (
            <div className="flex items-center min-w-0 flex-1">
              <div className="w-[480px] shrink-0 max-w-full">
                <Input
                  type="text"
                  value={editedOrgnzName}
                  onChange={(e) => setEditedOrgnzName(e.target.value)}
                  className="w-full"
                  clearable
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && onConfirm()}
                  maxLength={30}
                />
              </div>
            </div>
          ) : (
            <h1 className="text-title-1 min-w-0 flex-1">
              <Tooltip delayDuration={200} className="block w-full min-w-0">
                <TooltipTrigger asChild>
                  <span className="block min-w-0 w-full truncate">{editedOrgnzName}</span>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
                  {editedOrgnzName}
                </TooltipContent>
              </Tooltip>
            </h1>
          )}
        </div>
        <div className="shrink-0">
          {!isEdit ? (
            <Button type="button" variant="muted" onClick={toggleEdit}>
              <img src="/images/common/icon_pencil.svg" alt="연필 아이콘" className="mr-1.5" />
              수정
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={onConfirm}
              disabled={saving}
            >
              <Check className="h-4 w-4 mr-1.5" />
              {saving ? '저장 중...' : '변경'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

DepartmentNameEditor.displayName = 'DepartmentNameEditor'
