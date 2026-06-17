import { cva } from "class-variance-authority"
export const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-2 py-1 text-body-4 font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-disabled text-gray-2",
        disabled: "border-transparent bg-disabled text-gray-1",
        disabled2: "border-transparent bg-disabled-background text-gray-1",
        outline: "border-gray-2 text-gray-3 bg-transparent",
        primary: "border-transparent bg-primary text-primary-foreground",
        "primary-light": "border-transparent bg-primary-10 text-primary",
        "primary-outline": "border-primary text-primary bg-transparent",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        "secondary-light": "border-transparent bg-secondary-10 text-secondary",
        "secondary-outline": "border-secondary text-secondary bg-transparent",
        common: "border-transparent bg-gray-4 text-primary-foreground",
        "common-outline": "border-gray-4 text-gray-4 bg-transparent",
        success: "border-transparent bg-point-success text-white",
        danger: "border-transparent bg-danger text-white",
        greenDeep: "border-transparent bg-primary text-primary-foreground",
        greenLight: "border-transparent bg-primary-10 text-primary",
        greenBorder: "border-primary text-primary bg-white",
        blueDeep: "border-transparent bg-secondary text-secondary-foreground",
        blueLight: "border-transparent bg-secondary-10 text-secondary",
        blueBorder: "border-secondary text-secondary bg-white",
        gray: "border-transparent bg-disabled text-gray-4",
        green: "border-transparent bg-primary-10 text-gray-4",
        rounded: "border-input bg-white text-gray-3 rounded-full px-3 py-[3px] text-body-6",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)
