import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  AlertDialog as AlertDialogRoot,
  AlertDialogAction as AlertDialogActionPrimitive,
  AlertDialogCancel as AlertDialogCancelPrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialogFooter as AlertDialogFooterPrimitive,
  AlertDialogHeader as AlertDialogHeaderPrimitive,
  AlertDialogOverlay as AlertDialogOverlayPrimitive,
  AlertDialogPortal,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger,
} from "@/shared/primitives/alert-dialog"
import { buttonVariants } from "@/shared/ui/styles/button.variants"
export {
  AlertDialogRoot as AlertDialog,
  AlertDialogPortal,
  AlertDialogTrigger,
}

export const AlertDialogOverlay = React.forwardRef<
  React.ElementRef<typeof AlertDialogOverlayPrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogOverlayPrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogOverlayPrimitive
    ref={ref}
    className={cn(
      "fixed inset-0 z-alert bg-foreground opacity-40",
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
AlertDialogOverlay.displayName = "AlertDialogOverlay"

export const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogContentPrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogContentPrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogPortal>
    <AlertDialogOverlay />
    <AlertDialogContentPrimitive
      ref={ref}
      className={cn(
      "fixed left-[50%] top-[50%] z-alert grid w-[480px] translate-x-[-50%] translate-y-[-50%] gap-7 rounded-xl bg-background px-7 pt-10 pb-7 duration-200",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[50%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[50%]",
      className
    )}
    {...props}
  />
  </AlertDialogPortal>
))
AlertDialogContent.displayName = "AlertDialogContent"

export const AlertDialogHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <AlertDialogHeaderPrimitive
    className={cn("flex flex-col gap-2 text-center", className)}
    {...props}
  />
)
AlertDialogHeader.displayName = "AlertDialogHeader"

export const AlertDialogFooter = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <AlertDialogFooterPrimitive className={cn("flex gap-3", className)} {...props} />
)
AlertDialogFooter.displayName = "AlertDialogFooter"

export const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogTitlePrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogTitlePrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogTitlePrimitive
    ref={ref}
    className={cn("text-center text-title-7", className)}
    {...props}
  />
))
AlertDialogTitle.displayName = "AlertDialogTitle"

export const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogDescriptionPrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogDescriptionPrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogDescriptionPrimitive
    ref={ref}
    className={cn("text-body-2 text-gray-3", className)}
    {...props}
  />
))
AlertDialogDescription.displayName = "AlertDialogDescription"

export const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertDialogActionPrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogActionPrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogActionPrimitive ref={ref} className={cn(buttonVariants(), className)} {...props} />
))
AlertDialogAction.displayName = "AlertDialogAction"

export const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertDialogCancelPrimitive>,
  React.ComponentPropsWithoutRef<typeof AlertDialogCancelPrimitive>
>(({ className, ...props }, ref) => (
  <AlertDialogCancelPrimitive
    ref={ref}
    className={cn(buttonVariants({ variant: "common", size: "lg" }), className)}
    {...props}
  />
))
AlertDialogCancel.displayName = "AlertDialogCancel"
