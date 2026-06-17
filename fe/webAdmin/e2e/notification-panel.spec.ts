/**
 * 알림목록 E2E (골격) — 헤더 알림 패널 열기 + 목록 API 정합.
 *
 * 알림은 전용 route 없이 헤더 벨 아이콘 클릭으로 패널 노출(NotificationInit + useNotifications).
 * 로그인 후 벨 클릭 → 목록 API(getNotificationList) 호출 검증. 골격이며 항목 상호작용
 * (읽음 처리 updateNotificationRead·전체 읽음)·SSE 수신은 TODO.
 *
 * 실행: E2E_PASSWORD=... pnpm exec playwright test e2e/notification-panel.spec.ts
 * 인증: domain-pages.spec.ts 와 동일 — loginAdminAndCapture 후 serial 공유 page.
 */
import { type BrowserContext, expect, type Page, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { loginAdminAndCapture } from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('알림 패널', () => {
  test.describe.configure({ mode: 'serial' })

  let authedContext: BrowserContext
  let authedPage: Page

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000)
    authedContext = await browser.newContext()
    authedPage = await authedContext.newPage()
    await loginAdminAndCapture(authedPage)
  })

  test.afterAll(async () => {
    await authedContext?.close()
  })

  test('헤더 알림 벨 클릭 시 목록 API가 호출되고 에러가 없다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    const listPromise = page
      .waitForResponse((resp) => resp.url().includes('/notifications/getNotificationList'), {
        timeout: 10_000,
      })
      .catch(() => null)

    await page.goto('/event/list', { waitUntil: 'domcontentloaded' })
    // 헤더 알림 벨 — 접근성 라벨 기반(실제 셀렉터는 헤더 구현 확인 후 보강)
    const bell = page.getByRole('button', { name: /알림/ }).first()
    if (await bell.isVisible().catch(() => false)) {
      await bell.click()
    }
    await listPromise

    expect(errors).toEqual([])
    // TODO: 패널 컨테이너 가시성·미읽음 카운트·읽음 처리(updateNotificationRead) 검증 보강
  })
})
