import { Check } from "lucide-react"

import { cn } from "@/shared/lib/utils"
import { PASSWORD_REQUIREMENTS } from '@/shared/lib/validation/primitives'
interface PasswordRequirementsProps {
  password: string
  className?: string
}

export const PasswordRequirements = ({ password, className }: PasswordRequirementsProps) => {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {PASSWORD_REQUIREMENTS.map((requirement) => {
        const isValid = requirement.check(password)
        return (
          <div
            key={requirement.id}
            className={cn(
              "flex items-center gap-1 text-body-4 transition-colors",
              isValid ? "text-primary" : "text-disabled-foreground"
            )}
          >
            <Check
              className={cn(
                "w-4 h-4 transition-colors",
                isValid ? "text-primary" : "text-disabled-foreground"
              )}
            />
            <span>{requirement.label}</span>
          </div>
        )
      })}
    </div>
  )
}
PasswordRequirements.displayName = "PasswordRequirements"
