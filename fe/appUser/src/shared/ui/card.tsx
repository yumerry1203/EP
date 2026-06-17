import * as React from 'react'
import { View, type ViewProps } from 'react-native'

import { cn } from '@/shared/lib/utils'
// ----------------------------------------------------------------
// Card
// ----------------------------------------------------------------
const Card = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('rounded-xl border border-input bg-background', className)}
      {...props}
    />
  )),
)
Card.displayName = 'Card'

// ----------------------------------------------------------------
// CardHeader
// ----------------------------------------------------------------
const CardHeader = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('flex flex-col p-6', className)}
      {...props}
    />
  )),
)
CardHeader.displayName = 'CardHeader'

// ----------------------------------------------------------------
// CardTitle
// ----------------------------------------------------------------
const CardTitle = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('leading-none tracking-tight', className)}
      {...props}
    />
  )),
)
CardTitle.displayName = 'CardTitle'

// ----------------------------------------------------------------
// CardDescription
// ----------------------------------------------------------------
const CardDescription = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('text-muted-foreground', className)}
      {...props}
    />
  )),
)
CardDescription.displayName = 'CardDescription'



// ----------------------------------------------------------------
// CardContent
// ----------------------------------------------------------------
const CardContent = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('p-6 pt-0', className)}
      {...props}
    />
  )),
)
CardContent.displayName = 'CardContent'

// ----------------------------------------------------------------
// CardFooter
// ----------------------------------------------------------------
const CardFooter = React.memo(
  React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
    <View
      ref={ref}
      className={cn('flex-row items-center p-6 pt-0', className)}
      {...props}
    />
  )),
)
CardFooter.displayName = 'CardFooter'

export { Card, CardContent,CardDescription, CardFooter, CardHeader, CardTitle }
