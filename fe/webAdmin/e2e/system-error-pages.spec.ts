/**
 * 시스템 에러 전면 E2E — Figma 네트워크·일시적 오류 (appUser SystemErrorPage 와 동일 분기)
 *
 * - 비로그인: `/error/network`, `/error/404`, notFound URL 직접 접속
 * - 로그인 후: getEventList mock → `SystemErrorPage` 오버레이 (E2E_PASSWORD)
 *
 * 실행: `pnpm -F webAdmin e2e -- e2e/system-error-pages.spec.ts`
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const NETWORK_TITLE = '네트워크에 연결할 수 없습니다'
const TEMPORARY_TITLE = '일시적인 오류가 발생했습니다'

const EVENT_LIST_HEADING = '전체 행사 조회'

const isEventListPost = (url: string, method: string) =>
  url.includes('/event/getEventList') && method === 'POST'

test.describe('시스템 에러 전면 (공개 라우트)', () => {
  test('네트워크 오류 전면 /error/network', async ({ page }) => {
    test.setTimeout(60_000)
    await page.goto('/error/network')
    await expect(page.getByRole('heading', { name: NETWORK_TITLE })).toBeVisible({
      timeout: 15_000,
    })
    await expect(
      page.getByText('모바일 데이터 또는 Wi-Fi 연결 상태를 확인 후 다시 시도해 주세요.'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: '재시도' })).toBeVisible()
    await expect(page.locator('img[alt="logo"]')).toBeVisible()
    await expect(page.getByText('Copyright © FINGATE Corp. All Rights Reserved.')).toBeVisible()
  })

  test('일시적 오류 전면 /error/404', async ({ page }) => {
    await page.goto('/error/404')
    await expect(page.getByRole('heading', { name: TEMPORARY_TITLE })).toBeVisible()
    await expect(page.getByText('서비스 이용에 불편을 드려 죄송합니다.')).toBeVisible()
    await expect(page.getByText('잠시 후 다시 이용해 주세요.')).toBeVisible()
    await expect(page.getByRole('button', { name: '재시도' })).toBeVisible()
  })

  test('없는 URL은 notFoundComponent 로 일시적 오류 전면', async ({ page }) => {
    await page.goto('/e2e-route-does-not-exist-404-test')
    await expect(page.getByRole('heading', { name: TEMPORARY_TITLE })).toBeVisible()
    await expect(page.getByRole('button', { name: '재시도' })).toBeVisible()
  })
})

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const loginEventList = async (page: import('@playwright/test').Page) => {
  const pageErrors: string[] = []
  page.on('pageerror', (err) => pageErrors.push(err.message))

  await page.goto('/')
  await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
  await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
  await submitPasswordLoginAndContinue(page, 'event-list', {
    email: e2eCredentials.adminEmail,
    password: e2eCredentials.password,
  })
  await expect(page.getByRole('heading', { name: EVENT_LIST_HEADING })).toBeVisible({
    timeout: 30_000,
  })
  expect(pageErrors).toEqual([])
  return pageErrors
}

const routeEventListPost = async (
  page: import('@playwright/test').Page,
  handler: (route: import('@playwright/test').Route) => Promise<void>,
) => {
  await page.route(
    (url) => url.href.includes('/event/getEventList'),
    async (route) => {
      if (!isEventListPost(route.request().url(), route.request().method())) {
        await route.continue()
        return
      }
      await handler(route)
    },
  )
}

describeIfServer('시스템 에러 오버레이 (로그인·Query onError)', () => {
  test('행사 목록 502 응답 시 temporary 오버레이', async ({ page }) => {
    test.setTimeout(90_000)
    await loginEventList(page)

    await routeEventListPost(page, async (route) => {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          code: 500,
          message: 'Internal Server Error',
          data: null,
        }),
      })
    })

    const responseWait = page.waitForResponse(
      (r) => isEventListPost(r.url(), r.request().method()) && r.status() === 502,
      { timeout: 30_000 },
    )
    await page.getByRole('button', { name: '검색' }).click()
    await responseWait

    await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: TEMPORARY_TITLE })).toBeVisible()
    await expect(page.getByRole('alertdialog').getByRole('button', { name: '재시도' })).toBeVisible()
  })

  test('행사 목록 요청 차단 시 network 오버레이', async ({ page }) => {
    test.setTimeout(90_000)
    await loginEventList(page)

    await routeEventListPost(page, async (route) => route.abort('failed'))

    await Promise.all([
      page.waitForEvent('requestfailed', {
        predicate: (req) => isEventListPost(req.url(), req.method()),
        timeout: 30_000,
      }),
      page.getByRole('button', { name: '검색' }).click(),
    ])

    await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: NETWORK_TITLE })).toBeVisible()
    await expect(page.getByRole('alertdialog').getByRole('button', { name: '재시도' })).toBeVisible()
  })
})
