/**
 * 권한(ROLE)별 로그인 E2E — 5종 × 2계정 = 10
 *
 * - O R A P: 로그인 후 /event/list + 「전체 행사 조회」
 * - U(USER): /auth/result/access + 「앱에서 만나요!」
 *
 * 실행: `E2E_PASSWORD` 쉘 또는 `e2e/.env.local`(템플릿: `e2e/.env.local.example`) → `pnpm e2e` (또는 `pnpm e2e login-roles`)
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import {
  E2E_ROLE_SCENARIOS,
  e2eCredentials,
  hasE2ePassword,
} from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

describeIfServer('권한(ROLE)별 로그인 — O·R·A·P·U', () => {
  const pwd = e2eCredentials.password

  for (const s of E2E_ROLE_SCENARIOS) {
    test(`[${s.role}] ${s.label}`, async ({ page }) => {
      test.setTimeout(60_000) // select-client 흐름 포함 충분한 여유
      test.skip(!s.email?.trim(), `env 미설정: 해당 ROLE용 E2E 이메일 없음`)

      await page.goto('/')
      await page.getByLabel(/이메일/i).fill(s.email)
      await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(pwd)
      if (s.expectAccessPage) {
        await submitPasswordLoginAndContinue(page, 'access', { email: s.email, password: pwd })
        await expect(page.getByRole('heading', { name: '앱에서 만나요!' })).toBeVisible({ timeout: 12_000 })
        return
      }
      await submitPasswordLoginAndContinue(page, 'event-list', { email: s.email, password: pwd })
      await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({ timeout: 15_000 })
    })
  }
})
