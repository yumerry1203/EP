import * as React from 'react'
import { Pressable, ScrollView, View } from 'react-native'

import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Context
// ----------------------------------------------------------------
interface TabsContextValue {
  value: string
  onValueChange: (value: string) => void
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

const useTabs = () => {
  const context = React.useContext(TabsContext)
  if (!context) {
    throw new Error('Tabs 컴포넌트는 반드시 <Tabs> 내부에서 사용해야 합니다.')
  }
  return context
}

// ----------------------------------------------------------------
// Tabs Root
// ----------------------------------------------------------------
interface TabsProps {
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
  children: React.ReactNode
  className?: string
}

const Tabs = ({
  defaultValue,
  value,
  onValueChange,
  children,
  className,
}: TabsProps) => {
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? '')

  const isControlled = value !== undefined
  const currentValue = isControlled ? value : internalValue
  const setValue = isControlled ? onValueChange! : setInternalValue

  return (
    <TabsContext.Provider value={{ value: currentValue, onValueChange: setValue }}>
      <View className={className}>{children}</View>
    </TabsContext.Provider>
  )
}

// ----------------------------------------------------------------
// TabsList
// ----------------------------------------------------------------
interface TabsListProps {
  children: React.ReactNode
  className?: string
  /**
   * true 면 ScrollView 감싸기 (탭이 많을 때 가로 스크롤)
   */
  scrollable?: boolean
}

const TabsList = ({ children, className, scrollable = false,  }: TabsListProps) => {
  const inner = (
    <View
      accessibilityRole="tablist"
      className={cn(
        'flex-row items-stretch justify-center h-14 mx-6',
        className,
      )}
    >
      {children}
    </View>
  )

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        bounces={false}
      >
        {inner}
      </ScrollView>
    )
  }

  return inner
}

// ----------------------------------------------------------------
// TabsTrigger
// ----------------------------------------------------------------
interface TabsTriggerProps {
  value: string
  children: React.ReactNode
  className?: string
  textClassName?: string
  disabled?: boolean
}

const TabsTrigger = ({
  value,
  children,
  className,
  textClassName,
  disabled,
}: TabsTriggerProps) => {
  const { value: selectedValue, onValueChange } = useTabs()
  const isSelected = selectedValue === value

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(value)}
      disabled={disabled}
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected, disabled }}
      className={cn(
        'flex-1 items-center justify-center px-2.5 border-b border-input',
        isSelected ? 'border-foreground border-b-2' : 'border-input',
        disabled && 'opacity-40',
        className,
      )}
    >
      {typeof children === 'string' ? (
        <Text
          variant={isSelected ? 'm-6' : 'm-7'}
          className={cn(
            'text-center',
            isSelected ? 'text-foreground' : 'text-disabled-foreground',
            textClassName,
          )}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  )
}

// ----------------------------------------------------------------
// TabsContent
// ----------------------------------------------------------------
interface TabsContentProps {
  value: string
  children: React.ReactNode
  className?: string
}

const TabsContent = ({ value, children, className }: TabsContentProps) => {
  const { value: selectedValue } = useTabs()

  if (selectedValue !== value) return null

  return (
    <View
      className={className}
    >
      {children}
    </View>
  )
}

Tabs.displayName = 'Tabs'
TabsList.displayName = 'TabsList'
TabsTrigger.displayName = 'TabsTrigger'
TabsContent.displayName = 'TabsContent'

export { Tabs, TabsContent, TabsList, TabsTrigger }
