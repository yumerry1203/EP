import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'
import { Footer } from '@/widgets/footer/Footer'
import { AuthHeader } from '@/widgets/header/AuthHeader'
interface AuthLayoutProps {
  scrollable?: boolean
  children?: ReactNode
}

/**
 * 인증(비로그인) 영역 공통 레이아웃
 * - scrollable=false (기본): 전체 화면 고정 (로그인/찾기/결과 등)
 * - scrollable=true: 스크롤 허용 (회원가입/사업자 정보 등 긴 폼)
 */
export const AuthLayout = ({ scrollable = false, children }: AuthLayoutProps) => {
  return (
    <div
      className={cn(
        'flex min-w-0 w-full max-w-full flex-col overflow-x-hidden',
        scrollable ? 'min-h-screen' : 'h-screen justify-between items-center'
      )}
    >
      <AuthHeader />
        <div className="flex min-w-0 w-full flex-1 flex-col items-center justify-center">
          {children}
        </div>
      <Footer />
    </div>
  )
}
AuthLayout.displayName = 'AuthLayout'
