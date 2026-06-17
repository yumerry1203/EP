import type { SVGProps } from 'react'

import { cn } from '@/shared/lib/utils'

/**
 * 아이콘 공통 Props
 * SVGProps를 확장하여 모든 SVG 속성 사용 가능
 */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  className?: string
  size?: number
}

/**
 * 공통 아이콘 래퍼 컴포넌트
 * 모든 알림 아이콘의 공통 속성을 관리
 * currentColor를 사용하여 부모 요소의 color CSS 속성으로 색상 제어 가능
 */
interface BaseIconProps extends IconProps {
  children: React.ReactNode
  viewBox?: string
  useFill?: boolean // fill 기반 아이콘인지 stroke 기반인지
}

const BaseIcon = ({ 
  className, 
  size = 24, 
  children,
  viewBox = "0 0 24 24",
  useFill = false,
  ...props 
}: BaseIconProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      fill={useFill ? "currentColor" : "none"}
      stroke={useFill ? "none" : "currentColor"}
      strokeWidth={useFill ? undefined : "2"}
      strokeLinecap={useFill ? undefined : "round"}
      strokeLinejoin={useFill ? undefined : "round"}
      className={cn(className)}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

/**
 * 알림 아이콘 컴포넌트
 * 
 * 사용 예시:
 * <div className="text-primary">
 *   <NotificationEnvelopeIcon className="w-4 h-4" />
 * </div>
 */

/**
 * 알림 - 봉투 아이콘 (기본/안내 카테고리)
 * 배경 원형은 부모 div의 배경색으로 처리되므로 SVG 내부에는 포함하지 않음
 */
export const NotificationEnvelopeIcon = ({ className, size, ...props }: IconProps) => {
  return (
    <BaseIcon 
      className={className} 
      size={size} 
      viewBox="0 0 28 28"
      useFill={true}
      {...props}
    >
      <path 
        d="M19.9502 10.5625C19.9817 10.7034 20 10.8496 20 11V16C20 17.1046 19.1046 18 18 18H10C8.89543 18 8 17.1046 8 16V11C8 10.8497 8.01738 10.7034 8.04883 10.5625L13.7002 14.8008C13.8778 14.9336 14.1222 14.9336 14.2998 14.8008L19.9502 10.5625ZM18 9C18.5893 9 19.1174 9.25653 19.4834 9.66211L14 13.7744L8.51562 9.66211C8.88167 9.25625 9.41042 9 10 9H18Z" 
        fill="currentColor" 
      />
    </BaseIcon>
  )
}
NotificationEnvelopeIcon.displayName = 'NotificationEnvelopeIcon'

/**
 * 알림 - 달력 아이콘 (일정 카테고리)
 * 배경 원형은 부모 div의 배경색으로 처리되므로 SVG 내부에는 포함하지 않음
 */
export const NotificationCalendarIcon = ({ className, size, ...props }: IconProps) => {
  return (
    <BaseIcon 
      className={className} 
      size={size} 
      viewBox="0 0 28 28"
      useFill={true}
      {...props}
    >
      <path 
        fillRule="evenodd" 
        clipRule="evenodd" 
        d="M12.0269 8.4557C12.0269 8.20402 11.8229 8 11.5712 8C11.3195 8 11.1155 8.20402 11.1155 8.4557V9.36709H10.9636C9.62132 9.36709 8.5332 10.4552 8.5332 11.7975V12.2532H19.4699V11.7975C19.4699 10.4552 18.3818 9.36709 17.0395 9.36709H16.8876V8.4557C16.8876 8.20402 16.6836 8 16.4319 8C16.1803 8 15.9762 8.20402 15.9762 8.4557V9.36709H12.0269V8.4557ZM8.5332 13.1646H19.4699V17.5696C19.4699 18.9119 18.3818 20 17.0395 20H10.9636C9.62132 20 8.5332 18.9119 8.5332 17.5696V13.1646Z" 
        fill="currentColor" 
      />
      <path 
        d="M11 15.5C11 15.2239 11.2239 15 11.5 15H13.5C13.7761 15 14 15.2239 14 15.5C14 15.7761 13.7761 16 13.5 16H11.5C11.2239 16 11 15.7761 11 15.5Z" 
        fill="white" 
      />
    </BaseIcon>
  )
}
NotificationCalendarIcon.displayName = 'NotificationCalendarIcon'

/**
 * 알림 - 사용자 아이콘 (권한 카테고리)
 * 배경 원형은 부모 div의 배경색으로 처리되므로 SVG 내부에는 포함하지 않음
 */
export const NotificationUserIcon = ({ className, size, ...props }: IconProps) => {
  return (
    <BaseIcon 
      className={className} 
      size={size} 
      viewBox="0 0 28 28"
      useFill={true}
      {...props}
    >
      <path d="M16.758 10.6505C16.758 12.1143 15.5713 13.301 14.1075 13.301C12.6437 13.301 11.457 12.1143 11.457 10.6505C11.457 9.18666 12.6437 8 14.1075 8C15.5713 8 16.758 9.18666 16.758 10.6505Z" fill="currentColor" />
      <path d="M8.80664 18.7486C8.80664 16.4065 10.7053 14.5078 13.0474 14.5078H15.1678C17.5099 14.5078 19.4086 16.4065 19.4086 18.7486C19.4086 19.5293 18.7757 20.1622 17.995 20.1622H10.2202C9.43953 20.1622 8.80664 19.5293 8.80664 18.7486Z" fill="currentColor" />
    </BaseIcon>
  )
}
NotificationUserIcon.displayName = 'NotificationUserIcon'
