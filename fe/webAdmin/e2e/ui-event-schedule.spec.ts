/**
 * 행사관리 · 일정(이동) CRUD UI 변이 E2E (self-cleaning)
 *
 * 로그인 → 행사 생성 → 일정 생성(이동) → 수정 → 삭제. teardown 에서 행사 논리 삭제.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01), dev 서버 Google Maps 키.
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-schedule.spec.ts
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  clickAlert,
  createEventViaUI,
  createMoveScheduleViaUI,
  deleteEventViaApi,
  loginAdminAndCapture,
  submitAndExpectSuccess,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('행사관리 · 일정(이동) CRUD (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('일정 생성·전체참가·수정·삭제', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인 + 행사 생성', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      const created = await createEventViaUI(page)
      eventCode = created.eventCode
      expect(eventCode.length).toBeGreaterThan(0)
    })

    await test.step('일정 생성(이동)', async () => {
      await createMoveScheduleViaUI(page, eventCode)
    })

    await test.step('전체 참가 설정 (eventScheduleCode 전송 회귀 가드)', async () => {
      // 일정 생성 직후 첫 날짜 아코디언은 펼쳐진 상태. 전체선택 체크박스 → 「전체 참가」 버튼.
      const selectAll = page.locator('[id^="select-all-"]').first()
      await expect(selectAll).toBeVisible({ timeout: 15_000 })
      await selectAll.click()

      const fullBtn = page.getByRole('button', { name: '전체 참가', exact: true })
      await expect(fullBtn).toBeEnabled({ timeout: 10_000 })

      // submitAndExpectSuccess 는 body.success 만 보지만, 이 버그는 잘못된 식별자에도
      // success:true + updatedScheduleCount:0 로 응답될 수 있어 응답 body 를 직접 단언한다.
      const respPromise = page.waitForResponse(
        (r) =>
          r.url().includes('/event/schedule/participant/updateEventScheduleParticipant') &&
          r.request().method() === 'POST',
        { timeout: 30_000 },
      )
      await fullBtn.click()
      const resp = await respPromise
      expect(resp.status()).toBe(200)
      const body = (await resp.json()) as {
        success?: boolean
        message?: string
        data?: { updatedScheduleCount?: number }
      }
      expect(body.success, `전체 참가 실패: ${body.message}`).toBe(true)
      // 핵심 회귀 가드: 선택 일정의 eventScheduleCode 를 보내야 서버가 일정을 매칭해 갱신한다.
      // 과거 버그처럼 eventScheduleNo(번호)를 보내면 매칭 0건 → updatedScheduleCount === 0.
      expect(body.data?.updatedScheduleCount ?? 0).toBeGreaterThanOrEqual(1)

      await clickAlert(page) // 전체 참가 완료 success alert
    })

    await test.step('일정 수정', async () => {
      await page.getByRole('button', { name: '편집' }).first().click()
      const editDlg = page.getByRole('dialog').filter({ hasText: '일정 수정' })
      await expect(editDlg).toBeVisible({ timeout: 10_000 })

      await editDlg.getByPlaceholder(/일정 제목/).fill('E2E 일정 수정')

      await submitAndExpectSuccess(
        page,
        '/event/schedule/updateEventSchedule',
        () => editDlg.getByRole('button', { name: '수정', exact: true }).click(),
        '일정 수정 실패',
      )
      await clickAlert(page)
      await expect(editDlg).not.toBeVisible({ timeout: 10_000 })
      await expect(page.getByText('E2E 일정 수정').first()).toBeVisible({ timeout: 15_000 })
    })

    await test.step('일정 삭제', async () => {
      await submitAndExpectSuccess(
        page,
        '/event/schedule/updateStateEventSchedule',
        async () => {
          await page.getByRole('button', { name: '삭제' }).first().click()
          await clickAlert(page, '삭제', '삭제하시겠습니까') // confirm
        },
        '일정 삭제 실패',
      )
      await clickAlert(page) // 삭제 완료 success alert
      await expect(page.getByText('E2E 일정 수정')).toHaveCount(0, { timeout: 15_000 })
    })
  })
})
