/**
 * 행사관리 · 교통수단 CRUD UI 변이 E2E (self-cleaning)
 *
 * 로그인 → 행사 생성 → 이동 일정 시드 → 교통수단 등록(BUS)·수정·삭제. teardown 에서 행사 논리 삭제.
 * 교통수단은 "이동(MV)" 유형 일정에만 등록 가능하므로 이동 일정을 먼저 만든다.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01), dev 서버 Google Maps 키.
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-transport.spec.ts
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

describeIfServer('행사관리 · 교통수단 CRUD (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('교통수단 등록·수정·삭제', async ({ page }) => {
    test.setTimeout(200_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인 + 행사 생성 + 이동 일정 시드', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      const created = await createEventViaUI(page)
      eventCode = created.eventCode
      expect(eventCode.length).toBeGreaterThan(0)
      await createMoveScheduleViaUI(page, eventCode)
    })

    await test.step('교통수단 등록', async () => {
      await page.goto(`/event/transport/list?eventCode=${eventCode}`)
      // 교통 그리드 = 이동 일정 행(accordion). 첫 행 chevron 렌더 대기 → 펼치기 → 「교통수단 등록」 노출
      const chevron = page.locator('img[src*="icon_chevron_right"]').first()
      await chevron.waitFor({ state: 'visible', timeout: 15_000 })
      await chevron.click()
      await page.getByRole('button', { name: '교통수단 등록' }).first().click()

      const dlg = page.getByRole('dialog').filter({ hasText: '교통수단 등록' })
      await expect(dlg).toBeVisible({ timeout: 10_000 })

      // 유형 BUS(default) — 버스 번호·좌석 수·탑승 마감시간
      await dlg.getByPlaceholder('버스 번호 입력').fill('E2E1234')
      await dlg.getByPlaceholder('좌석 수 입력').fill('40')
      await dlg.getByPlaceholder('숫자 입력').fill('30')

      await submitAndExpectSuccess(
        page,
        '/event/transport/insertEventTransport',
        () => dlg.getByRole('button', { name: '등록', exact: true }).click(),
        '교통수단 등록 실패',
      )
      await clickAlert(page) // 교통수단이 등록되었습니다
      await expect(dlg).not.toBeVisible({ timeout: 10_000 })
      await expect(page.getByText('E2E1234').first()).toBeVisible({ timeout: 15_000 })
    })

    await test.step('교통수단 수정', async () => {
      await page.getByRole('button', { name: '수정', exact: true }).first().click()
      const editDlg = page.getByRole('dialog').filter({ hasText: '교통수단 수정' })
      await expect(editDlg).toBeVisible({ timeout: 10_000 })

      await editDlg.getByPlaceholder('버스 번호 입력').fill('E2E5678')

      await submitAndExpectSuccess(
        page,
        '/event/transport/updateEventTransport',
        () => editDlg.getByRole('button', { name: '수정', exact: true }).click(),
        '교통수단 수정 실패',
      )
      await clickAlert(page) // 교통수단이 수정되었습니다
      await expect(editDlg).not.toBeVisible({ timeout: 10_000 })
      await expect(page.getByText('E2E5678').first()).toBeVisible({ timeout: 15_000 })
    })

    await test.step('교통수단 삭제', async () => {
      // 카드 체크박스 선택 → 「선택 삭제」 노출 → confirm.
      // 상단 배정상태 필터 체크박스(전체/배정전/…)가 앞에 있으므로 카드 체크박스는 DOM 마지막.
      await page.getByRole('checkbox').last().check()

      await submitAndExpectSuccess(
        page,
        '/event/transport/deleteBulkEventTransport',
        async () => {
          await page.getByRole('button', { name: '선택 삭제' }).first().click()
          await clickAlert(page, '삭제', '삭제하시겠습니까') // confirm
        },
        '교통수단 삭제 실패',
      )
      await clickAlert(page) // 선택한 교통수단이 삭제되었습니다
      await expect(page.getByText('E2E5678')).toHaveCount(0, { timeout: 15_000 })
    })
  })
})
