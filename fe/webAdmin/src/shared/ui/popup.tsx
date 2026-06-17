import * as React from 'react'

import { cn } from '@/shared/lib/utils'

import { Button } from './button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './dialog'
export interface PopupProps {
  /**
   * 팝업 열림 상태
   */
  open: boolean
  /**
   * 팝업 상태 변경 콜백
   */
  onOpenChange: (open: boolean) => void
  /**
   * 타이틀
   */
  title: string
  /**
   * 내용
   */
  children: React.ReactNode
  /**
   * 취소 버튼 텍스트
   */
  cancelText?: string
  /**
   * 확인 버튼 텍스트
   */
  confirmText?: string
  /**
   * 취소 버튼 클릭 핸들러.
   * `false`를 반환(또는 Promise<false>)하면 팝업을 닫지 않음 — 상위 확인 모달 등 이후에 닫을 때 사용.
   */
  onCancel?: () => void | boolean | Promise<void | boolean>
  /**
   * 확인 버튼 클릭 핸들러 (async 지원)
   */
  onConfirm?: () => void | Promise<void>
  /**
   * 사이즈
   */
  size?: 'sm' | 'md' | 'lg'
  /**
   * 확인 버튼 비활성화 (예: 요청 중)
   */
  confirmDisabled?: boolean
  /**
   * 확인 버튼만 비활성처럼 회색 표시 — 클릭은 가능(유효성 등은 onConfirm에서 처리)
   *
   * @deprecated Zod + react-hook-form에서는 `confirmDisabled={!form.formState.isValid}` 만으로 버튼을 막고
   *   스타일·클릭을 일치시키는 편을 권장합니다. 레거시 팝업 이관 전까지 prop은 유지합니다.
   */
  confirmMuted?: boolean
  /**
   * 확인 버튼이 비활성일 때 호버 툴팁 콘텐츠.
   * 함수로 넘기면 기본 confirm 버튼 노드를 받아 전체 래핑 구조(예: Tooltip)를 외부에서 직접 구성할 수 있습니다.
   */
  confirmDisabledTooltipContent?: React.ReactNode | ((confirmButtonNode: React.ReactNode) => React.ReactNode)
  /**
   * 취소 버튼 숨김
   */
  hideCancel?: boolean
  /**
   * 확인 버튼 숨김
   */
  hideConfirm?: boolean
  /**
   * 타이틀 정렬 (기본값: center)
   */
  titleAlign?: 'left' | 'center'
  /**
   * 높이 (예: '500px', '60rem', '80vh' 등)
   */
  height?: string
  /**
   * 본문 영역 세로 스크롤 여부 (기본값: true).
   * `false`이면 `overflow-visible` — SingleComplete 등 내부 absolute 드롭다운이 팝업 박스 밖으로 펼쳐지도록 할 때 사용.
   */
  bodyScrollable?: boolean
  /**
   * X(닫기) 버튼 전용 핸들러.
   * 제공 시 `onCancel` 을 거치지 않고 직접 호출 — `onCancel`이 `false`를 반환해도 닫기를 막지 않아야 하는 경우(예: FilterModal 초기화 버튼)에 사용.
   */
  onClose?: () => void
}

const sizeClasses = {
  sm: 'max-w-[480px]',    // 480px (팝업 S)
  md: 'max-w-[800px]',    // 800px (팝업 M)
  lg: 'max-w-[1200px]',   // 1200px (팝업 L)
}

export const Popup = React.forwardRef<HTMLDivElement, PopupProps>(({
  open,
  onOpenChange,
  title,
  children,
  cancelText = '취소',
  confirmText = '추가',
  onCancel,
  onConfirm,
  size = 'md',
  confirmDisabled = false,
  confirmMuted = false,
  confirmDisabledTooltipContent,
  hideCancel = false,
  hideConfirm = false,
  titleAlign = 'center',
  height,
  bodyScrollable = true,
  onClose,
  }, ref) => {
  /** 취소·닫기(X)·오버레이로 닫기 — `onCancel`이 `false`면 닫지 않음 */
  const dismiss = async () => {
    if (onCancel) {
      const result = await Promise.resolve(onCancel())
      if (result === false) return
    }
    onOpenChange(false)
  }

  const handleDialogOpenChange = (next: boolean) => {
    if (next) return
    void dismiss()
  }

  const handleConfirm = async () => {
    await onConfirm?.()
  }

  const confirmButtonNode = (
    <Button
      type="button"
      variant="default"
      size="lg"
      onClick={() => void handleConfirm()}
      disabled={confirmDisabled}
      className={cn(
        'min-w-[200px]',
        confirmMuted &&
          !confirmDisabled &&
          '!border !border-disabled !bg-disabled !text-disabled-foreground shadow-none [background-image:none] hover:!bg-disabled hover:!text-disabled-foreground',
      )}
    >
      {confirmText}
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        ref={ref}
        className={cn(
          sizeClasses[size],
          'p-0 gap-0 rounded-xl',
          'flex flex-col max-h-[80vh] pb-7',
          !bodyScrollable && 'overflow-visible',
        )}
        style={height ? { height } : undefined}
      >
        <DialogHeader
          className={cn(
            'relative flex h-[72px] shrink-0 items-center justify-center px-7',
            height && 'flex-shrink-0',
          )}
        >
          <DialogTitle
            className={cn(
              'text-title-4',
              titleAlign === 'center' ? 'text-center' : 'text-left',
            )}
          >
            {title}
          </DialogTitle>
          <button
            type="button"
            className="absolute right-7 top-6 size-6"
            onClick={onClose ?? (() => void dismiss())}
            aria-label="닫기"
          >
            <img src="/images/icons/icon_close_black.svg" alt="" className="size-6" />
          </button>
        </DialogHeader>
 
        {/* Content */} 
        <div className={cn(
          bodyScrollable
            ? 'overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable_both-edges]'
            : 'overflow-visible',
          'min-h-content px-7 w-full',
        )}
        >
          <div className="flex-1 ">
            {children}
          </div>
        </div>

        {/* Footer */}
        {(!hideCancel || !hideConfirm) && (
          <div className={cn(
            "relative px-7 pt-10 flex flex-row justify-center items-center gap-3",
            height && "flex-shrink-0"
          )}>
            {!hideCancel && (
              <Button
                type="button"
                variant="common"
                size="lg"
                onClick={() => void dismiss()}
                className="min-w-[200px]"
              >
                {cancelText}
              </Button>
            )}
            {!hideConfirm && (
              confirmDisabled && confirmDisabledTooltipContent ? (
                typeof confirmDisabledTooltipContent === 'function' ? (
                  <>{confirmDisabledTooltipContent(confirmButtonNode)}</>
                ) : (
                  <span className="relative inline-flex min-w-[200px] justify-center">
                    <span className="peer inline-flex min-w-[200px] justify-center">{confirmButtonNode}</span>
                    <div
                      className="pointer-events-none absolute left-0  z-10 w-max max-w-[calc(100vw-56px)] -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-5 py-3 text-body-2 text-white opacity-0 shadow-md transition-opacity duration-150 peer-hover:opacity-100"
                    >
                      {confirmDisabledTooltipContent}
                    </div>
                  </span>
                )
              ) : (
                confirmButtonNode
              )
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
})
Popup.displayName = "Popup"
