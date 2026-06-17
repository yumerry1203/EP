/**
 * 파일 업로드 컴포넌트 (드래그/클릭, 단일·멀티, inputVariants 스타일)
 * - 기획: 드래그 앤 드롭 + 멀티 파일 지원
 * - 드래그로 넣은 파일은 input 보안 제한으로 e.target.files에 없음 → onFilesChange 사용 권장
 */
import { type VariantProps } from 'class-variance-authority'
import { X } from 'lucide-react'
import { memo, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { forwardRef } from 'react'

import { cn } from '@/shared/lib/utils'
import { inputWrapperVariants } from '@/shared/ui/styles/input.variants'
export interface FileUploadProps
  extends Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'size' | 'type' | 'value' | 'onChange'
    >,
    VariantProps<typeof inputWrapperVariants> {
  /** 단일(false) / 멀티(true) 파일 선택 */
  multiple?: boolean
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** 멀티일 때 선택된 파일 목록 전달 (onChange와 함께 사용 가능) */
  onFilesChange?: (files: File[]) => void
  /**
   * 단일 선택(또는 멀티에서 각 파일) 직후 검증. 문자열이면 해당 파일은 반영하지 않음.
   */
  validateFile?: (file: File) => string | undefined
  /** validateFile이 거부 메시지를 반환했을 때 */
  onValidateFail?: (message: string) => void
  /**
   * true면 검증 실패해도 파일명을 인풋에 남기고 에러 테두리 표시(업로드 onChange는 호출하지 않음)
   */
  displayInvalidSelection?: boolean
}
const FileUpload = memo(
  forwardRef<HTMLInputElement, FileUploadProps>(
    (
      {
        error,
        disabled = false,
        size = 'default',
        multiple = false,
        onChange,
        onFilesChange,
        validateFile,
        onValidateFail,
        displayInvalidSelection = false,
        ...props
      },
      ref
    ) => {
      const [files, setFiles] = useState<File[]>([])
      const [isDragging, setIsDragging] = useState(false)
      /** displayInvalidSelection 시 검증 실패 → 인풋 error 스타일 */
      const [validationFailed, setValidationFailed] = useState(false)
      const internalRef = useRef<HTMLInputElement>(null)

      useImperativeHandle(ref, () => internalRef.current as HTMLInputElement)

      const hasError =
        Boolean(error) ||
        validationFailed ||
        (props['aria-invalid'] === true || props['aria-invalid'] === 'true')

      const applyFiles = useCallback(
        (newFiles: FileList | null) => {
          if (!newFiles?.length) {
            setFiles([])
            setValidationFailed(false)
            onFilesChange?.([])
            return
          }
          const list = Array.from(newFiles)
          setFiles(list)
          onFilesChange?.(list)
        },
        [onFilesChange]
      )

      const handleFileChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
          const newFiles = e.target.files
          const newList = newFiles ? Array.from(newFiles) : []
          if (validateFile && newList.length > 0) {
            const toCheck = multiple ? newList : [newList[0]]
            for (const f of toCheck) {
              const msg = validateFile(f)
              if (msg) {
                onValidateFail?.(msg)
                if (displayInvalidSelection && !multiple) {
                  setValidationFailed(true)
                  applyFiles(newFiles)
                }
                e.target.value = ''
                return
              }
            }
          }
          setValidationFailed(false)
          // 멀티 모드에서 이미 파일이 있으면 추가(append), 없으면 교체
          if (multiple && newList.length > 0) {
            setFiles((prev) => {
              const next = prev.length > 0 ? [...prev, ...newList] : newList
              onFilesChange?.(next)
              return next
            })
          } else {
            applyFiles(newFiles)
          }
          onChange?.(e)
          e.target.value = ''
        },
        [
          multiple,
          onFilesChange,
          applyFiles,
          onChange,
          validateFile,
          onValidateFail,
          displayInvalidSelection,
        ]
      )

      const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (!e.dataTransfer.types.includes('Files')) return
        setIsDragging(true)
      }, [])

      const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)
      }, [])

      const handleDrop = useCallback(
        (e: React.DragEvent) => {
          e.preventDefault()
          e.stopPropagation()
          setIsDragging(false)
          if (disabled) return
          const dropped = e.dataTransfer.files
          if (!dropped?.length) return
          const list = multiple ? Array.from(dropped) : [dropped[0]]
          if (validateFile) {
            for (const f of list) {
              const msg = validateFile(f)
              if (msg) {
                onValidateFail?.(msg)
                if (displayInvalidSelection && !multiple) {
                  setValidationFailed(true)
                  setFiles(list)
                  onFilesChange?.(list)
                }
                return
              }
            }
          }
          setValidationFailed(false)
          setFiles(list)
          onFilesChange?.(list)
        },
        [disabled, multiple, onFilesChange, validateFile, onValidateFail, displayInvalidSelection]
      )

      const handleClearAll = useCallback(() => {
        const input = internalRef.current
        if (input) {
          input.value = ''
          setFiles([])
          setValidationFailed(false)
          onFilesChange?.([])
          input.dispatchEvent(new Event('change', { bubbles: true }))
        }
      }, [onFilesChange])

      const handleRemoveOne = useCallback(
        (index: number) => {
          setFiles((prev) => {
            const next = prev.filter((_, i) => i !== index)
            if (next.length === 0) setValidationFailed(false)
            onFilesChange?.(next)
            return next
          })
        },
        [onFilesChange]
      )

      const hasFiles = files.length > 0
      const zoneContent = (
        <>
          <img
            src="/images/common/icon_upload.svg"
            alt="파일 업로드"
            className="shrink-0 w-12 h-12"
          />
          <p className="text-body-5 text-gray-2">
            파일을 드래그하거나 클릭하여 업로드해 주세요.
          </p>
        </>
      )

      return (
        <div className="relative">
          <input
            ref={internalRef}
            type="file"
            className="hidden"
            multiple={multiple}
            onChange={handleFileChange}
            disabled={disabled}
            {...props}
          />

          {!hasFiles && (
            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-label="파일 선택 영역. Enter 또는 스페이스로 파일 선택"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (!disabled) internalRef.current?.click()
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => internalRef.current?.click()}
              className={cn(
                'flex flex-col items-center justify-center gap-4 p-[58px] rounded-md cursor-pointer transition-colors',
                'bg-disabled hover:bg-disabled/80',
                isDragging && 'ring-2 ring-primary bg-primary/5',
                disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              {zoneContent}
            </div>
          )}

          {hasFiles && (
            <div className="space-y-2">
              {multiple ? (
                files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}-${file.size}`}
                    className={cn(
                      inputWrapperVariants({ error: hasError, size }),
                      'flex min-h-14 w-full items-center gap-3 !h-auto !p-4',
                      disabled && 'opacity-50',
                    )}
                  >
                    <img
                      src="/images/icons/icon_file.svg"
                      alt=""
                      className="pointer-events-none h-5 w-5 shrink-0"
                    />
                    <p className="min-w-0 flex-1 break-words text-body-1 text-foreground">
                      {file.name}
                    </p>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveOne(index)}
                        disabled={disabled}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-point-gray transition-colors hover:bg-point-gray/80 disabled:opacity-50"
                        aria-label="파일 제거"
                      >
                        <X className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div
                  className={cn(
                    inputWrapperVariants({ error: hasError, size }),
                    'flex min-h-14 w-full items-center gap-3 !h-auto !p-4',
                    disabled && 'opacity-50',
                  )}
                >
                  <img
                    src="/images/icons/icon_file.svg"
                    alt=""
                    className="pointer-events-none h-5 w-5 shrink-0"
                  />
                  <p className="min-w-0 flex-1 break-words text-body-1 text-foreground">
                    {files[0].name}
                  </p>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={disabled}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-point-gray transition-colors hover:bg-point-gray/80 disabled:opacity-50"
                      aria-label="파일 제거"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>
                  </div>
                </div>
              )}
              {multiple && files.length > 0 && (
                <button
                  type="button"
                  onClick={() => internalRef.current?.click()}
                  className="text-body-5 text-primary hover:underline"
                >
                  + 파일 추가
                </button>
              )}
            </div>
          )}
        </div>
      )
    }
  )
)
FileUpload.displayName = 'FileUpload'

export { FileUpload }
