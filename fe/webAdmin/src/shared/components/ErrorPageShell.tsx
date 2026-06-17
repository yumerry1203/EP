import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

type ErrorPageShellProps = {
  children: ReactNode
  className?: string
}

/**
 * 에러 전용 전면 레이아웃 (Figma PC Header + gradient Contents + Footer).
 * `/error/*`, root `notFoundComponent`·`errorComponent` 등 네비/사이드바 없는 셸에서 공용.
 */
export const ErrorPageShell = ({ children, className }: ErrorPageShellProps) => {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="w-full border-b border-input px-[60px] py-3">
        <Link to="/">
          <img
            src="/images/logo.svg"
            alt="logo"
            width={75}
            height={28}
            fetchPriority="high"
          />
        </Link>
      </header>
      <main
        className={cn(
          'relative flex flex-1 flex-col items-center justify-center px-4',
          'bg-gradient-to-b from-primary/[0.04] via-point-cyan/[0.04] to-background',
          className,
        )}
      >
        {children}
      </main>
      <footer className="w-full bg-muted">
        <div className="mx-auto py-3.5">
          <p className="text-center text-body-6 text-gray-2">
            Copyright © FINGATE Corp. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
ErrorPageShell.displayName = 'ErrorPageShell'
