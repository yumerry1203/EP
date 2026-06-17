import { useId } from 'react'

import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
const MAX_ORGNZ_NAME_LENGTH = 30

export interface OrgnzEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orgnzName: string
  onNameChange: (name: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export const OrgnzEditModal = ({
  open,
  onOpenChange,
  orgnzName,
  onNameChange,
  onConfirm,
  onCancel,
}: OrgnzEditModalProps) => {
  const inputId = useId()

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="조직명 수정"
      cancelText="취소"
      confirmText="수정"
      confirmDisabled={!orgnzName.trim() || orgnzName.length > MAX_ORGNZ_NAME_LENGTH}
      size="sm"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <div className="space-y-2 mr-3">
        <label htmlFor={inputId} className="text-body-1">조직명</label>
        <div className="relative">
          <Input
            id={inputId}
            type="text"
            value={orgnzName}
            onChange={(e) => {
              const value = e.target.value
              if (value.length <= MAX_ORGNZ_NAME_LENGTH) onNameChange(value)
            }}
            maxLength={MAX_ORGNZ_NAME_LENGTH}
            placeholder="조직명을 입력하세요"
            endIcon={
              <div className=" items-center">
                <div className="absolute right-1 top-1/2 -translate-y-1/2 text-body-4 flex items-center">
                  <span>{orgnzName.length}</span>
                  <span className="text-gray-3">/</span>
                  <span className="text-gray-2">{MAX_ORGNZ_NAME_LENGTH}</span>
                </div>
              </div>
            }
          />
        </div>
      </div>
    </Popup>
  )
}

OrgnzEditModal.displayName = 'OrgnzEditModal'
