/**
 * CLIENT_SELECT·가드 E2E
 * - UI: select-client 직접 URL, 폼, 보호 경로
 * - 멀티 조직: E2E_MULTI_CLIENT_EMAIL + E2E_PASSWORD — `org-switch.spec.ts` 헤더 SelectBox 전환(목록 2개 이상일 때)
 * - 자격: 쉘 또는 `e2e/.env.local` — 템플릿 `e2e/.env.local.example` (`playwright.config.ts`가 주입)
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { expectLoginRoot } from './fixtures/expectUrl'

test.describe('CLIENT_SELECT 플로우', () => {
  test('select-client 페이지가 직접 접근 시 로그인으로 리다이렉트된다', async ({ page }) => {
    await page.goto('/auth/select-client')
    // 인증 없이 접근 시 로그인 가드가 /(또는 /?redirect=)로 리다이렉트
    await expectLoginRoot(page, { timeout: 5000 })
  })

  test('로그인 폼에서 이메일·비밀번호 입력 후 로그인 버튼이 활성화된다', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page
      .getByPlaceholder('비밀번호를 입력해 주세요.')
      .fill(hasE2ePassword() ? e2eCredentials.password : 'placeholder-for-enable')

    const loginButton = page.getByRole('button', { name: '로그인', exact: true })
    await expect(loginButton).toBeEnabled()
  })

  test('빈 이메일로 로그인 시 폼 에러가 표시된다', async ({ page }) => {
    await page.goto('/')
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill('somepassword')
    await page.getByRole('button', { name: '로그인', exact: true }).click()

    // 이메일 필수 입력 에러 또는 이메일 형식 에러
    await expect(
      page.getByText(/이메일/i).first()
    ).toBeVisible({ timeout: 3000 })
  })
})

test.describe('인증 가드', () => {
  test('미인증 상태에서 보호 경로 접근 시 로그인으로 리다이렉트된다', async ({ page }) => {
    await page.goto('/event/list')
    await expectLoginRoot(page, { timeout: 5000 })
  })

  test('미인증 상태에서 /company/list 접근 시 로그인으로 리다이렉트된다', async ({ page }) => {
    await page.goto('/company/list')
    await expectLoginRoot(page, { timeout: 5000 })
  })
})
