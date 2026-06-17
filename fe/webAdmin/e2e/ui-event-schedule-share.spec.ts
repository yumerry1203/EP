/**
 * 일정 공유 사전 점검 UI E2E — stale shareCheck 캐시 회귀 가드
 *
 * 1) 참가자 미등록 상태에서 공유 → 차단
 * 2) 전체 참가 후 재공유 → getEventScheduleShareCheck 재조회 + shareableYn='Y' + 확인 팝업
 *
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-schedule-share.spec.ts
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  clickAlert,
  createEventViaUI,
  createMoveScheduleViaUI,
  deleteEventViaApi,
  loginAdminAndCapture,
  seedEventParticipantViaApi,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

const shareCheckResponse = (page: import('@playwright/test').Page) =>
  page.waitForResponse(
    (r) =>
      r.url().includes('/event/schedule/getEventScheduleShareCheck') &&
      r.request().method() === 'POST',
    { timeout: 30_000 }
  )

describeIfServer('행사관리 · 일정 공유 사전 점검 (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('참가자 등록 후 stale 캐시 없이 공유 확인 팝업까지 진행한다', async ({ page, request }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인 + 단일일 행사·일정 생성', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      const created = await createEventViaUI(page, { fromOffset: 7, toOffset: 7 })
      eventCode = created.eventCode
      expect(eventCode.length).toBeGreaterThan(0)
      await createMoveScheduleViaUI(page, eventCode, 'E2E 공유 일정')
    })

    await test.step('참가자 미등록 — 공유 차단', async () => {
      const shareBtn = page.getByRole('button', { name: '일정 공유', exact: true })
      await expect(shareBtn).toBeVisible({ timeout: 15_000 })

      const checkPromise = shareCheckResponse(page)
      await shareBtn.click()
      const checkResp = await checkPromise
      expect(checkResp.status()).toBe(200)

      const checkBody = (await checkResp.json()) as {
        success?: boolean
        data?: { shareableYn?: string; blockingItemList?: { blockingType?: string }[] }
      }
      expect(checkBody.success).toBe(true)
      expect(checkBody.data?.shareableYn).toBe('N')

      await clickAlert(
        page,
        '확인',
        /참가자가 미등록된 일정이 있습니다|일정이 미등록된 날짜가 있습니다/
      )
    })

    await test.step('참가자 1명 시드 (API) — shareCheck PARTICIPANT_NOT_REGISTERED 해소 전제', async () => {
      // "전체 참가"는 행사 참가자 전원을 일정에 등록 — 행사 참가자 0명이면 성공해도 0명이라 shareCheck N 유지.
      const seeded = await seedEventParticipantViaApi(
        page,
        request,
        apiBaseUrl,
        accessToken,
        eventCode
      )
      if (!seeded) {
        test.skip(true, '참가자 시드 실패(가용 구성원 없음 또는 마스킹 rate limit) — 환경 제약')
      }
    })

    await test.step('전체 참가 설정', async () => {
      const selectAll = page.locator('[id^="select-all-"]').first()
      await expect(selectAll).toBeVisible({ timeout: 15_000 })
      await selectAll.click()

      const fullBtn = page.getByRole('button', { name: '전체 참가', exact: true })
      await expect(fullBtn).toBeEnabled({ timeout: 10_000 })

      const respPromise = page.waitForResponse(
        (r) =>
          r.url().includes('/event/schedule/participant/updateEventScheduleParticipant') &&
          r.request().method() === 'POST',
        { timeout: 30_000 }
      )
      await fullBtn.click()
      const resp = await respPromise
      expect(resp.status()).toBe(200)
      const body = (await resp.json()) as {
        success?: boolean
        data?: { updatedScheduleCount?: number }
      }
      expect(body.success).toBe(true)
      expect(body.data?.updatedScheduleCount ?? 0).toBeGreaterThanOrEqual(1)

      await clickAlert(page)
    })

    await test.step('전체 참가 후 — shareCheck 재조회 + 확인 팝업', async () => {
      const shareBtn = page.getByRole('button', { name: '일정 공유', exact: true })
      await expect(shareBtn).toBeEnabled({ timeout: 10_000 })

      const checkPromise = shareCheckResponse(page)
      await shareBtn.click()
      const checkResp = await checkPromise
      expect(checkResp.status()).toBe(200)

      const checkBody = (await checkResp.json()) as {
        success?: boolean
        data?: { shareableYn?: string; blockingItemList?: { blockingType?: string }[] }
      }
      expect(checkBody.success).toBe(true)
      expect(checkBody.data?.shareableYn).toBe('Y')
      expect(checkBody.data?.blockingItemList ?? []).toHaveLength(0)

      const confirmDlg = page
        .getByRole('alertdialog')
        .filter({ hasText: '등록하신 일정을 참가자 앱에 공유할까요' })
      await expect(confirmDlg).toBeVisible({ timeout: 10_000 })
      await confirmDlg.getByRole('button', { name: '취소', exact: true }).click()
      await expect(confirmDlg).not.toBeVisible({ timeout: 10_000 })
    })
  })
})
