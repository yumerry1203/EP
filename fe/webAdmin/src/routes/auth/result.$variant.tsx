import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { lazy, Suspense, useEffect } from 'react'

import { getAuthStateSync } from '@/app/router/guards'
import { useLogout } from '@/features/auth/logout/useLogout'
import { type ResultVariant, resultVariants } from '@/features/auth/result/resultVariants'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * ResultView (AuthResultIllustration + lottie-react 포함) 지연 로드.
 * routeTree.gen.ts 가 모든 라우트를 정적 import 하므로, React.lazy 를 써야
 * lottie 청크가 결과 화면 방문 시에만 다운로드된다 (초기 번들 제외).
 */
const LazyResultView = lazy(() =>
  import('@/features/auth/result/ui/ResultView').then((m) => ({ default: m.ResultView })),
)

/** 인증만 필요한 variant (로그인/조직 선택 후 USER → access) */
const AUTH_ONLY_VARIANTS = ['access'] as const

const VALID_VARIANTS = Object.keys(resultVariants) as ResultVariant[]

/**
 * 결과 화면 접근 가드
 * - 잘못된 variant → '/' 리다이렉트 (잘못된 화면/가드 조합 방지)
 * - access: 로그인/조직 선택 후 진입 → 인증된 사용자만 접근
 * - owner, partner, user: 회원가입 완료 후에만 접근 (sessionStorage 플래그)
 */
const resultPageGuard = (variant?: string) => {
  if (typeof window === 'undefined') return

  if (!variant || !VALID_VARIANTS.includes(variant as ResultVariant)) {
    throw redirect({ to: '/' })
  }

  const { isAuthenticated } = getAuthStateSync()

  if (AUTH_ONLY_VARIANTS.includes(variant as (typeof AUTH_ONLY_VARIANTS)[number])) {
    if (!isAuthenticated) {
      throw redirect({ to: '/' })
    }
    return
  }

  const signupCompleted = sessionStorage.getItem('signup-completed')
  if (!signupCompleted) {
    throw redirect({ to: '/' })
  }
}

/**
 * 결과 화면 공통 페이지
 * URL 파라미터로 variant를 받아 resultVariants와 매칭
 *
 * variant: access, owner, partner, user (admin 가입 플로우 없음)
 */
const ResultPage = () => {
  const { variant } = Route.useParams()
  const navigate = useNavigate()
  const { mutate: logoutMutate } = useLogout()

  // 가드에서 이미 유효한 variant만 통과시키므로 non-null 단언 사용
  const resultVariant = variant as ResultVariant

  // 브라우저 뒤로가기 차단: popstate 인터셉트로 URL을 현재 페이지에 고정.
  // TanStack Router의 navigate()는 pushState를 사용해 popstate를 발생시키지 않으므로
  // 프라이머리 버튼 동작(handlePrimaryAction)에는 영향 없음.
  useEffect(() => {
    window.history.pushState(null, '', window.location.href)
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href)
    }
    window.addEventListener('popstate', handlePopState)
    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  const handlePrimaryAction = () => {
    if (resultVariant === 'access') {
      void logoutMutate()
      return
    }
    navigate({ to: '/' })
  }

  return (
    <AuthLayout>
      <Suspense fallback={<div className="relative flex w-full h-full" />}>
        <LazyResultView variant={resultVariant} onPrimaryAction={handlePrimaryAction} />
      </Suspense>
    </AuthLayout>
  )
}
ResultPage.displayName = 'ResultPage'

export const Route = createFileRoute('/auth/result/$variant')({
  beforeLoad: ({ params }) => {
    resultPageGuard(params.variant)
  },
  component: ResultPage,
})
