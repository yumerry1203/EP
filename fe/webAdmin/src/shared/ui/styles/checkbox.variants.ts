import { cva } from "class-variance-authority"
export const checkboxVariants = cva([
  "peer w-5 h-5 shrink-0 rounded-sm border outline-none overflow-hidden",
  "border-input bg-background",
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
  "data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary",
  "aria-invalid:ring-danger/20 aria-invalid:border-danger",
  "data-[disabled]:cursor-not-allowed data-[disabled]:border-input data-[disabled]:bg-disabled",
  "[&[data-state=checked][data-disabled]]:bg-disabled [&[data-state=checked][data-disabled]]:border-input [&[data-state=checked][data-disabled]]:text-muted-foreground",
])
