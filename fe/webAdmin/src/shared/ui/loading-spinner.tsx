import { gradientColors } from '@repo/design-token/tokens'
import * as React from 'react'

import { cn } from '@/shared/lib/utils'

interface LoadingSpinnerProps {
  className?: string
}

/**
 * 커스텀 로딩 스피너
 *
 * 흰 링 트랙 위에 그라데이션 아크가 회전하는 스피너.
 * 기본 크기 40×40 (h-10 w-10). className으로 크기 오버라이드 가능.
 *
 * @example
 * <LoadingSpinner />
 * <LoadingSpinner className="h-6 w-6" />
 */
export const LoadingSpinner = React.forwardRef<HTMLDivElement, LoadingSpinnerProps>(
  ({ className }, ref) => (
    <div ref={ref} role="status" aria-label="로딩 중" className={cn('h-10 w-10', className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full animate-spin"
      >
        <path
          d="M36 20C36 11.1634 28.8366 4 20 4C11.1634 4 4 11.1634 4 20C4 28.8366 11.1634 36 20 36C28.8366 36 36 28.8366 36 20ZM40 20C40 31.0457 31.0457 40 20 40C8.9543 40 0 31.0457 0 20C0 8.9543 8.9543 0 20 0C31.0457 0 40 8.9543 40 20Z"
          fill="white"
        />
        <path
          d="M36 20C36 17.8988 35.5863 15.8182 34.7822 13.877C33.9782 11.9358 32.7992 10.1723 31.3135 8.6865C29.8277 7.2008 28.0642 6.0218 26.123 5.2178C24.1818 4.4137 22.1011 4 20 4C18.8954 4 18 3.1046 18 2C18 0.8954 18.8954 0 20 0C22.6263 0 25.2269 0.5174 27.6533 1.5225C30.0798 2.5276 32.2854 4.0002 34.1426 5.8574C35.9998 7.7146 37.4724 9.9202 38.4775 12.3467C39.4826 14.7731 40 17.3737 40 20C40 21.1046 39.1046 22 38 22C36.8954 22 36 21.1046 36 20Z"
          fill="url(#loading-spinner-gradient)"
        />
        <defs>
          <linearGradient
            id="loading-spinner-gradient"
            x1="18"
            y1="11"
            x2="40"
            y2="11"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor={gradientColors.primary[0]} />
            <stop offset="1" stopColor={gradientColors.primary[1]} />
          </linearGradient>
        </defs>
      </svg>
    </div>
  ),
)
LoadingSpinner.displayName = 'LoadingSpinner'
