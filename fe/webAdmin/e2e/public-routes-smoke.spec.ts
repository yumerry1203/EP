/**
 * 공개 라우트 render-smoke (L2) — 인증 불요 화면이 런타임 크래시 없이 마운트되는지.
 *
 * domain-pages.spec.ts = 인증 후 주요 페이지 스모크(이미 존재). 이 스펙은 그 사각지대인
 * **공개(비인증) 라우트**를 커버 — "코딩됐는데 크래시"를 정적 스캐너(impl-scan)가 못 잡는 부분.
 *
 * 검증: 페이지 진입 시 pageerror 0 + <body> 가시 + 에러바운더리/빈화면 아님.
 * 실행: `pnpm dev:admin`(localhost:8001) 후 `pnpm exec playwright test e2e/public-routes-smoke.spec.ts`.
 * 데이터/백엔드 불요(렌더만). 라우트는 registry/unit-registry.yaml 의 공개 route 와 정합.
 */
import { expect, test } from '@playwright/test'

// registry 공개(비인증) route — 추가 시 여기 1줄
const PUBLIC_ROUTES: { path: string; name: string }[] = [
  { path: '/', name: '로그인' },
  { path: '/auth/sign-up-choice', name: '회원가입 유형선택' },
  { path: '/auth/sign-up', name: '회원가입 폼' },
  { path: '/auth/business-info', name: '사업자정보' },
  { path: '/auth/find-id', name: '아이디 찾기' },
  { path: '/auth/find-pw', name: '비밀번호 찾기' },
  { path: '/terms/PrivacyPolicyPage', name: '개인정보 처리방침' },
  { path: '/error/404', name: '404' },
  { path: '/error/network', name: '네트워크 오류' },
  { path: '/sms', name: 'SMS 랜딩' },
]

test.describe('공개 라우트 render-smoke', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.name} (${route.path}) 가 크래시 없이 마운트된다`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (err) => errors.push(err.message))

      await page.goto(route.path, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('body')).toBeVisible()
      // 에러바운더리 풀스크린 문구가 떠 있으면 크래시로 간주
      await expect(page.getByText('문제가 발생했습니다')).toHaveCount(0)

      expect(errors, `pageerror on ${route.path}`).toEqual([])
    })
  }
})
