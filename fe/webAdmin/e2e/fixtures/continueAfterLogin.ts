/**
 * CLIENT_SELECT(다중 조직) 응답 시 /auth/select-client 에서 이어가기
 * - O·R·A·P: 「어드민 접속」→ /event/list
 * - U: 「APP 이동」→ /auth/result/access
 *
 * `POST …/web/v1/login` 은 **클릭 직후 곧바로** 끝날 수 있으므로, 대기는 반드시
 * 로그인 버튼 클릭 *전에* 등록해야 한다 (@repo/api/auth `login`).
 *
 * `retryCreds` 를 넘기면 네비게이션 실패 시(게이트웨이 레이트리밋 등) 폼을 다시 채워 **1회** 재시도한다.
 */
import type { Page, Response } from '@playwright/test'
import { expect } from '@playwright/test'

export type LoginRetryCreds = { email: string; password: string }

const isLoginPost = (resp: Response) =>
  resp.url().includes('/web/v1/login') && resp.request().method() === 'POST'

const navigateAfterLogin = async (
  page: Page,
  target: 'event-list' | 'access',
  t: number
): Promise<void> => {
  if (target === 'event-list') {
    await page.waitForURL(/\/event\/list|\/auth\/select-client/, { timeout: t })
    if (new URL(page.url()).pathname === '/auth/select-client') {
      const go = page.getByRole('button', { name: '어드민 접속' })
      await expect(go.first()).toBeVisible({ timeout: 12_000 })
      await go.first().click()
    }
    await page.waitForURL(/\/event\/list/, { timeout: 20_000 })
  } else {
    await page.waitForURL(/\/auth\/result\/access|\/auth\/select-client/, { timeout: t })
    if (new URL(page.url()).pathname === '/auth/select-client') {
      const go = page.getByRole('button', { name: 'APP 이동' })
      await expect(go.first()).toBeVisible({ timeout: 12_000 })
      await go.first().click()
    }
    await page.waitForURL(/\/auth\/result\/access/, { timeout: 20_000 })
  }
}

const clickLoginAndWaitRoute = async (
  page: Page,
  target: 'event-list' | 'access',
  t: number
): Promise<void> => {
  const loginDone = page.waitForResponse(isLoginPost, { timeout: t })
  await page.getByRole('button', { name: '로그인', exact: true }).click()
  await loginDone
  await navigateAfterLogin(page, target, t)
}

export const submitPasswordLoginAndContinue = async (
  page: Page,
  target: 'event-list' | 'access',
  retryCreds?: LoginRetryCreds
): Promise<void> => {
  const t = 40_000

  try {
    await clickLoginAndWaitRoute(page, target, t)
  } catch (firstErr) {
    if (!retryCreds) throw firstErr
    // 게이트웨이 로그인 레이트리밋 윈도 통과 대기 — 풀스위트 직렬 실행 시 5초로는 부족한 사례 관측(2026-06-12)
    await new Promise((r) => setTimeout(r, 15000))
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(retryCreds.email)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(retryCreds.password)
    await clickLoginAndWaitRoute(page, target, t)
  }
}
