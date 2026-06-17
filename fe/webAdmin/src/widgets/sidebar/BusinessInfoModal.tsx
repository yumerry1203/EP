

import { X } from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

export interface BusinessInfoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

const Bar = () => (
  <div className="inline-block w-px h-3 bg-input mx-2" aria-hidden></div>
)

/**
 * 사업자정보 
 */
export const BusinessInfoModal = ({ open, onOpenChange, children }: BusinessInfoModalProps) => {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="right"
        align="end"
        sideOffset={8}
        className={cn(
          'w-[416px] p-0',
          'border border-input',
          'bg-muted shadow-default',
          'rounded-xl overflow-hidden',
        )}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between bg-white px-7">
          <h2 className="m-0 text-left text-title-6">사업자정보</h2>
          <button
            type="button"
            className="flex h-6 w-6 shrink-0 items-center justify-center"
            onClick={() => onOpenChange(false)}
            aria-label="닫기"
          >
            <X className="w-6 h-6 text-gray-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-7">
          <div className="text-body-2 text-gray-3">
            <p>
              상호명 (주)핀게이트
              <Bar />
              대표자 한형규
            </p>
            <p>
              사업자 등록번호 349-81-02732  
              <Bar />
              주소 서울특별시 중구 칠패로 28, 3층 (주)핀게이트  
              <Bar />
              개인정보 보호 책임자 한형규
              <Bar />
              이메일  withus@fingate.kr
            </p>
            <p className="text-gray-4 text-body-1">전화번호 070-7954-2241</p>
          </div>
          <p className="text-body-8 text-gray-2">
            FINGATE @ 2023. All rights reserved.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
BusinessInfoModal.displayName = 'BusinessInfoModal'
