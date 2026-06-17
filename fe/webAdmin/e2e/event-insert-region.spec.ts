/**
 * 행사 등록 — Google Places 장소 선택 후 insertEvent 페이로드에 country·areaLevel1 포함 여부
 *
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 E2E_EMAIL_OWNER01), VITE_GOOGLE_MAPS_API_KEY(dev .env)
 * 실행: pnpm -F webAdmin e2e -- e2e/event-insert-region.spec.ts
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0
    ? test.describe
    : test.describe.skip

const WEEKDAY_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const

const addDays = (base: Date, days: number): Date => {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d
}

/** react-day-picker 한국어 aria-label — 예: "2026년 6월 9일 화요일" */
const koreanDayAriaLabel = (date: Date): RegExp => {
  const label = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAY_KO[date.getDay()]}`
  return new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
}

const pickDateRangeInPopup = async (
  page: import('@playwright/test').Page,
  dialog: import('@playwright/test').Locator,
) => {
  const from = addDays(new Date(), 7)
  const to = addDays(new Date(), 9)

  await dialog.getByRole('button', { name: '날짜 범위 선택' }).click()

  const monthGrid = page.getByRole('grid', { name: new RegExp(`${from.getMonth() + 1}월 ${from.getFullYear()}`) })
  await expect(monthGrid).toBeVisible({ timeout: 10_000 })

  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(from) }).click()
  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(to) }).click()

  const calDialog = page.getByRole('dialog').filter({ has: monthGrid })
  const confirmBtn = calDialog.getByRole('button', { name: /~\s*.*선택$/ })
  await expect(confirmBtn).toBeEnabled({ timeout: 5_000 })
  await confirmBtn.click({ timeout: 10_000 })
  await expect(monthGrid).not.toBeVisible({ timeout: 5_000 })
}

describeIfServer('행사 등록 insertEvent — region 필드', () => {
  test('Google Places 선택 시 insertEvent body에 country·areaLevel1이 포함된다', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })

    await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({
      timeout: 20_000,
    })

    await page.getByRole('button', { name: '행사 등록' }).click()

    const dialog = page.getByRole('dialog').filter({ hasText: '행사 정보 등록' })
    await expect(dialog).toBeVisible()

    await pickDateRangeInPopup(page, dialog)

    const uniqueTitle = `E2E_region_${Date.now()}`
    await dialog.getByPlaceholder(/행사 제목/).fill(uniqueTitle)

    const locationInput = dialog.getByPlaceholder('행사 위치를 검색해 주세요.')
    await locationInput.fill('서울특별시청')

    const suggestion = dialog.locator('[cmdk-item]').first()
    await expect(suggestion).toBeVisible({ timeout: 20_000 })
    await suggestion.click()

    await expect(dialog.locator('iframe')).toBeVisible({ timeout: 25_000 })
    await expect(dialog.getByText(/위도\./)).toBeVisible({ timeout: 10_000 })

    await dialog.getByPlaceholder('담당자명 입력').fill('E2E담당')
    await dialog.getByPlaceholder('담당자 연락처 입력').fill('010-1234-5678')
    await dialog.getByPlaceholder('담당자 연락처 입력').press('Tab')

    const registerBtn = dialog.getByRole('button', { name: '등록', exact: true })
    await expect(registerBtn).toBeEnabled({ timeout: 15_000 })

    const insertRequest = page.waitForRequest(
      (req) => req.url().includes('/event/insertEvent') && req.method() === 'POST',
      { timeout: 30_000 },
    )
    const insertResponse = page.waitForResponse(
      (resp) => resp.url().includes('/event/insertEvent') && resp.request().method() === 'POST',
      { timeout: 30_000 },
    )

    await dialog.getByText('추가 설정').click()
    await registerBtn.click()

    const req = await insertRequest
    const resp = await insertResponse
    expect(resp.status()).toBe(200)

    const body = req.postDataJSON() as {
      country?: string
      areaLevel1?: string
      placeLatitude?: number
      placeLongitude?: number
      eventTitle?: string
    }

    expect(body.eventTitle).toBe(uniqueTitle)
    expect(body.country?.trim().length).toBeGreaterThan(0)
    expect(body.areaLevel1?.trim().length).toBeGreaterThan(0)
    expect(body.placeLatitude).not.toBe(0)
    expect(body.placeLongitude).not.toBe(0)

    // 한국 장소 검색이면 country는 보통 '대한민국' 계열
    expect(body.country).toMatch(/대한민국|Korea|South Korea/i)

    const created = (await resp.json()) as { data?: { eventCode?: string } }
    console.log('[event-insert-region] insertEvent request:', {
      country: body.country,
      areaLevel1: body.areaLevel1,
      placeLatitude: body.placeLatitude,
      placeLongitude: body.placeLongitude,
      eventCode: created.data?.eventCode,
    })
  })
})
