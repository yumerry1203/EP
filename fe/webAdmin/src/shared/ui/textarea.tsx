import * as React from "react"

import { cn } from "@/shared/lib/utils"
export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
  showCharCount?: boolean // 문자 카운터 표시 여부
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, showCharCount, value, maxLength, ...props }, ref) => {
    const hasError = error ?? (props["aria-invalid"] === true || props["aria-invalid"] === "true")
    const shouldShowCharCount = showCharCount && maxLength !== undefined
    const currentLength = typeof value === 'string' ? value.length : 0

    return (
      <div className="relative w-full">
        <textarea
          className={cn(
            "flex w-full rounded-md border bg-background transition-colors",
            "ring-offset-background focus-visible:outline-none",
            "placeholder:text-disabled-foreground",
            "disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground",
            "text-body-1 px-6 py-5",
            "resize-none",
            hasError
              ? "border-danger focus-visible:border-danger focus-visible:ring-0"
              : "border-input focus-visible:border-primary-gradient focus-visible:ring-0 focus-visible:px-[1.4375rem] focus-visible:pt-[1.1875rem]",
            className,
            shouldShowCharCount && "pb-12 focus-visible:pb-12"
          )}
          ref={ref}
          value={value}
          maxLength={maxLength}
          {...props}
        />
        {shouldShowCharCount && (
          <div
            className="pointer-events-none absolute bottom-4 right-6 text-body-4 text-gray-2 tabular-nums"
            aria-hidden
          >
            <span className="text-foreground">{currentLength}</span>
            <span> / {maxLength}</span>
          </div>
        )}
      </div>
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
