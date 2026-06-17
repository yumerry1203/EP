import { useMemo } from "react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
const FieldSet = React.forwardRef<
  HTMLFieldSetElement,
  React.HTMLAttributes<HTMLFieldSetElement>
>(({ className, ...props }, ref) => {
  return (
    <fieldset
      ref={ref}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    />
  )
})
FieldSet.displayName = "FieldSet"

const FieldLegend = React.forwardRef<
  HTMLLegendElement,
  React.HTMLAttributes<HTMLLegendElement> & {
    variant?: "legend" | "label"
  }
>(({ className, variant = "legend", ...props }, ref) => {
  return (
    <legend
      ref={ref}
      className={cn(
        variant === "legend" && "mb-3 text-m-7",
        variant === "label" && "text-body-4",
        className
      )}
      {...props}
    />
  )
})
FieldLegend.displayName = "FieldLegend"

const FieldGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex w-full flex-col gap-6", className)}
      {...props}
    />
  )
})
FieldGroup.displayName = "FieldGroup"

const Field = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    orientation?: "vertical" | "horizontal" | "responsive"
  }
>(({ className, orientation = "vertical", ...props }, ref) => {
  return (
    <div
      ref={ref}
      role="group"
      data-orientation={orientation}
      className={cn(
        "flex w-full",
        orientation === "vertical" && "flex-col",
        orientation === "horizontal" && "flex-row items-start gap-4",
        orientation === "responsive" &&
          "flex-col @sm/field-group:flex-row @sm/field-group:items-start @sm/field-group:gap-4",
        className
      )}
      {...props}
    />
  )
})
Field.displayName = "Field"

const FieldContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex flex-1 flex-col gap-1.5", className)}
      {...props}
    />
  )
})
FieldContent.displayName = "FieldContent"

const FieldLabel = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement> & {
    asChild?: boolean
  }
>(({ className, asChild = false, ...props }, ref) => {
  const Comp = asChild ? React.Fragment : "label"
  return (
    <Comp
      ref={asChild ? undefined : ref}
      className={cn(
        !asChild && "block text-body-1 text-foreground",
        className
      )}
      {...props}
    />
  )
})
FieldLabel.displayName = "FieldLabel"

const FieldTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex items-center gap-2 text-body-4", className)}
      {...props}
    />
  )
})
FieldTitle.displayName = "FieldTitle"

const FieldDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("text-body-5 text-muted-foreground mt-2", className)}
      {...props}
    />
  )
})
FieldDescription.displayName = "FieldDescription"


const FieldError = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement> & {
    errors?: Array<{ message?: string } | undefined>
  }
>(({ className, children, errors, ...props }, ref) => {
  const content = useMemo(() => {
    if (children) {
      return children
    }
    if (!errors?.length) {
      return null
    }
    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]
    if (uniqueErrors?.length === 1) {
      return uniqueErrors[0]?.message
    }
    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error, index) =>
            error?.message && <li key={`${error.message}-${index}`}>{error.message}</li>
        )}
      </ul>
    )
  }, [children, errors])

  if (!content) {
    return null
  }

  return (
    <p
      ref={ref}
      role="alert"
      className={cn("mt-2 text-body-4 text-danger", className)}
      {...props}
    >
      {content}
    </p>
  )
})
FieldError.displayName = "FieldError"

export {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
//   FieldGroup,
//   FieldLegend,
//   FieldSet,
//   FieldContent,
//   FieldTitle,
}