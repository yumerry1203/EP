/**
 * 마이페이지 E2E (로그인 후)
 * - E2E_PASSWORD + E2E_ADMIN_EMAIL(기본 owner01) — login-roles·auth-smoke와 동일 자격 체계
 * - 자격: 쉘 또는 `e2e/.env.local` — 템플릿 `e2e/.env.local.example`
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

describeIfServer('마이페이지 (E2E_PASSWORD 필요)', () => {
  const pwd = e2eCredentials.password
  const email = e2eCredentials.adminEmail

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(email)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(pwd)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })
  })

  test('회원정보 탭으로 이동한다', async ({ page }) => {
    await page.goto('/mypage/userinfo')
    await expect(page).toHaveURL('/mypage/userinfo')
    await expect(page.getByText(/회원정보/i)).toBeVisible()
  })

  test('비밀번호변경 탭으로 이동한다', async ({ page }) => {
    await page.goto('/mypage/password')
    await expect(page).toHaveURL('/mypage/password')
    await expect(page.getByLabel(/현재 비밀번호/i)).toBeVisible()
  })
})
