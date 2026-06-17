/**
 * 약관재동의 render-smoke (L2, 골격) — /auth/terms-reagree 진입 시 크래시 없이 마운트.
 *
 * 약관재동의는 로그인 완료(step 99) stepData 의 termsReagreeRequired === true 일 때만 노출되는
 * **조건부 게이트**(applyAppLoginStepResult). 직접 진입은 게이트 상태(authFlowStore.pendingReagreeTermsList)가
 * 없어 리다이렉트될 수 있으나, render-smoke 는 "크래시 없이 마운트"만 검증한다.
 *
 * 실행: pnpm dev:admin(localhost:8001) 후 pnpm exec playwright test e2e/terms-reagree.spec.ts
 * 데이터/백엔드 불요(렌더만).
 */
import { expect, test } from '@playwright/test'

test.describe('약관재동의 render-smoke', () => {
  test('/auth/terms-reagree 가 크래시 없이 마운트된다', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/auth/terms-reagree', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toBeVisible()
    // 에러바운더리 풀스크린 문구가 떠 있으면 크래시로 간주
    await expect(page.getByText('문제가 발생했습니다')).toHaveCount(0)

    expect(errors, 'pageerror on /auth/terms-reagree').toEqual([])
  })

  // TODO: 전체 게이트 플로우 — 로그인(termsReagreeRequired) → 약관 체크 → 동의 → 인증·redirect.
  //       authFlowStore.pendingReagreeTermsList 세팅이 필요해 인증 픽스처 확장 후 작성.
  test.skip('약관 동의 후 인증·redirect (게이트 전체 플로우)', () => {})
})
