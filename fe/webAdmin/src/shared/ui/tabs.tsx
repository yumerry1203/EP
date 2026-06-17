import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  Tabs as TabsRoot,
  TabsContent as TabsContentPrimitive,
  TabsList as TabsListPrimitive,
  TabsTrigger as TabsTriggerPrimitive,
} from "@/shared/primitives/tabs"
export const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsRoot>,
  React.ComponentPropsWithoutRef<typeof TabsRoot>
>(({ className, ...props }, ref) => (
  <TabsRoot ref={ref} className={cn("flex flex-col", className)} {...props} />
))
Tabs.displayName = "Tabs"

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsListPrimitive>,
  React.ComponentPropsWithoutRef<typeof TabsListPrimitive>
>(({ className, ...props }, ref) => (
  <TabsListPrimitive
    ref={ref}
    className={cn(
      "inline-flex h-12 w-full items-center justify-center border-b border-input text-title-7 text-disabled-foreground",
      className
    )}
    {...props}
  />
))
TabsList.displayName = "TabsList"

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsTriggerPrimitive>,
  React.ComponentPropsWithoutRef<typeof TabsTriggerPrimitive>
>(({ className, ...props }, ref) => (
  <TabsTriggerPrimitive
    ref={ref}
    className={cn(
      "-mb-0.5 inline-flex flex-1 items-center justify-center whitespace-nowrap border-b-2 border-transparent px-2.5 py-2 transition-colors",
      "data-[state=active]:border-foreground data-[state=active]:text-foreground data-[state=active]:text-title-6",
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = "TabsTrigger"

export const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsContentPrimitive>,
  React.ComponentPropsWithoutRef<typeof TabsContentPrimitive>
>(({ className, ...props }, ref) => (
  <TabsContentPrimitive ref={ref} tabIndex={-1} className={cn("flex-1 outline-none", className)} {...props} />
))
TabsContent.displayName = "TabsContent"
