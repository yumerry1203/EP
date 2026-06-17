import { cva } from "class-variance-authority"
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center transition-colors relative isolate",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "disabled:bg-disabled disabled:text-disabled-foreground disabled:cursor-not-allowed disabled:border-disabled",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-primary-gradient text-primary-foreground font-semibold",
        secondary: "bg-primary text-secondary-foreground hover:bg-primary-50",
        danger: "bg-danger text-danger-foreground hover:bg-danger/90",
        outline: "border border-primary bg-primary-10 text-primary",
        common: "border border-common bg-background text-common-foreground hover:bg-primary-80 hover:text-primary-foreground hover:border-primary-80",
        muted: "border border-input bg-background text-gray-2",
        border: "border border-input bg-background text-gray-4 hover:bg-primary-80 hover:border-primary-80 hover:text-primary-foreground",
        ghost: "bg-transparent",
   
      },
      size: {
        sm: "h-7 px-3 rounded-sm text-body-8",
        default: "h-10 px-4 rounded-sm text-body-3",
        lg: "h-14 px-4 rounded-md text-body-1",
      },
    },
    compoundVariants: [
      {
        variant: "default",
        size: "lg",
        className: "text-title-8", 
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)
