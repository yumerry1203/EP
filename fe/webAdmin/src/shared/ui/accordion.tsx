import { ChevronDown } from "lucide-react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  Accordion as AccordionRoot,
  AccordionContent as AccordionContentPrimitive,
  AccordionItem as AccordionItemPrimitive,
  AccordionPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@/shared/primitives/accordion"
export { AccordionRoot as Accordion, AccordionItemPrimitive as AccordionItem }

export const AccordionHeader = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Header>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Header>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Header ref={ref} className={className} {...props} />
))
AccordionHeader.displayName = "AccordionHeader"

export const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionTriggerPrimitive>,
  React.ComponentPropsWithoutRef<typeof AccordionTriggerPrimitive>
>(({ className, children, asChild, ...props }, ref) => (
  // asChild=true 일 때 Radix Slot 이 children 을 단일 element 로 요구하므로
  // 기본 ChevronDown 자동 주입을 끈다(소비처가 자체 화살표 책임).
  <AccordionTriggerPrimitive
    ref={ref}
    asChild={asChild}
    className={cn(
      "flex flex-1 w-full text-left text-body-2 font-medium transition-all outline-none",
      "[&>button]:flex [&>button]:w-full [&>button]:min-w-0 [&>button]:items-center [&>button]:justify-between",
      "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
      "disabled:pointer-events-none disabled:opacity-50",
      "[&_button[data-state=open]>svg]:rotate-180",
      className
    )}
    {...props}
  >
    {asChild ? (
      children
    ) : (
      <>
        {children}
        <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200" />
      </>
    )}
  </AccordionTriggerPrimitive>
))
AccordionTrigger.displayName = "AccordionTrigger"

export const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionContentPrimitive>,
  React.ComponentPropsWithoutRef<typeof AccordionContentPrimitive>
>(({ className, children, ...props }, ref) => (
  <AccordionContentPrimitive
    ref={ref}
    className="overflow-hidden text-body-2 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
    {...props}
  >
    <div className={cn("pb-4 pt-0", className)}>{children}</div>
  </AccordionContentPrimitive>
))
AccordionContent.displayName = "AccordionContent"
