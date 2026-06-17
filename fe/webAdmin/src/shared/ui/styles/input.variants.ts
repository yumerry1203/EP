import { cva } from "class-variance-authority"

/**
 * 테두리·포커스는 wrapper가 담당 (gradient border, focus-within).
 * WebKit autofill inset shadow는 field(input)에만 적용되어 wrapper와 충돌하지 않음.
 */
export const inputWrapperVariants = cva(
  "relative w-full box-border overflow-hidden bg-background transition-colors",
  {
    variants: {
      size: {
        default: "rounded-md",
        sm: "rounded-sm",
      },
      error: {
        false:
          "border border-input focus-within:border-primary-gradient group/input-wrap",
        true: "border border-danger focus-within:border-danger",
      },
    },
    defaultVariants: {
      size: "default",
      error: false,
    },
  }
)

/** border 없음 — wrapper 안의 실제 input */
export const inputFieldVariants = cva(
  [
    "flex w-full min-w-0 border-0 bg-background shadow-none rounded-none",
    "focus-visible:outline-none focus-visible:ring-0",
    "placeholder:text-disabled-foreground",
    // disabled 입력값은 gray-4(진한 색) 유지 — bg-disabled + cursor-not-allowed가 비활성 표현,
    // placeholder:text-disabled-foreground(밝은 색)와 의도적으로 구분해 기존 값을 선명히 표시.
    "disabled:cursor-not-allowed disabled:bg-disabled disabled:text-gray-4",
  ],
  {
    variants: {
      size: {
        // 테두리 1px→2px 보정: 패딩·높이
        default:
          "h-14 text-body-1 placeholder:text-body-2 px-6 py-3.5 group-focus-within/input-wrap:h-[54px] group-focus-within/input-wrap:pl-[24px] group-focus-within/input-wrap:pr-[23px] group-focus-within/input-wrap:py-[13px]",
        sm: "h-10 text-body-4 placeholder:text-body-5 px-4 py-2.5 group-focus-within/input-wrap:h-[38px] group-focus-within/input-wrap:pl-[15px] group-focus-within/input-wrap:pr-[15px] group-focus-within/input-wrap:py-[9px]",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)
