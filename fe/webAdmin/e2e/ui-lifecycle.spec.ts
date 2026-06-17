/**
 * UI 라이프사이클 E2E — 실제 화면으로 행사 생성 → 목록 노출 확인 → 정리(삭제)
 *
 * event-insert-region(생성만, 데이터 잔존)과 달리 **생성한 행사를 teardown 에서 삭제**해
 * 반복 실행해도 데이터가 쌓이지 않는다(self-cleaning).
 *
 * 검증:
 *   ① 행사 등록 모달 — 날짜범위·Google Places 장소·담당자 입력 → insertEvent 200 + eventCode 캡처
 *   ② 목록(전체 행사 조회) 검색에 방금 만든 행사 노출
 *   ③ teardown — updateStateEvent(API)로 논리 삭제 (AT 재사용)
 *
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01), dev 서버 VITE_GOOGLE_MAPS_API_KEY.
 * 실행: pnpm -F webAdmin e2e e2e/ui-lifecycle.spec.ts
 */
import { expect, type Locator, type Page, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

const WEEKDAY_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const
const addDays = (base: Date, days: number) => {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d
}
const koreanDayAriaLabel = (date: Date): RegExp => {
  const label = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAY_KO[date.getDay()]}`
  return new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
}

const pickDateRangeInPopup = async (page: Page, dialog: Locator) => {
  const from = addDays(new Date(), 7)
  const to = addDays(new Date(), 9)
  await dialog.getByRole('button', { name: '날짜 범위 선택' }).click()
  const monthGrid = page.getByRole('grid', {
    name: new RegExp(`${from.getMonth() + 1}월 ${from.getFullYear()}`),
  })
  await expect(monthGrid).toBeVisible({ timeout: 10_000 })
  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(from) }).click()
  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(to) }).click()
  const calDialog = page.getByRole('dialog').filter({ has: monthGrid })
  const confirmBtn = calDialog.getByRole('button', { name: /~\s*.*선택$/ })
  await expect(confirmBtn).toBeEnabled({ timeout: 5_000 })
  await confirmBtn.click({ timeout: 10_000 })
  await expect(monthGrid).not.toBeVisible({ timeout: 5_000 })
}

describeIfServer('UI 라이프사이클 — 행사 생성→목록→삭제(self-cleaning)', () => {
  let createdEventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    // teardown — 생성한 행사 논리 삭제 (실패해도 무시)
    if (createdEventCode && accessToken && apiBaseUrl) {
      await request
        .post(`${apiBaseUrl}/event/updateStateEvent`, {
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
          data: { eventCode: createdEventCode },
        })
        .catch(() => {})
    }
  })

  test('행사 생성 → 목록 노출 → 정리', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    // ── 로그인 ──
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })
    await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({ timeout: 20_000 })

    // teardown 용 AT·apiBaseUrl 캡처
    accessToken = (await page.evaluate(() => localStorage.getItem('auth-access-token'))) ?? ''
    apiBaseUrl = await page.evaluate(() => {
      const origin = location.origin
      // /web/v1 prefix — 헬퍼와 동일 규약
      return `${origin}/web/v1`
    })

    // ── ① 행사 등록 모달 ──
    await page.getByRole('button', { name: '행사 등록' }).click()
    const dialog = page.getByRole('dialog').filter({ hasText: '행사 정보 등록' })
    await expect(dialog).toBeVisible()

    await pickDateRangeInPopup(page, dialog)

    const uniqueTitle = `E2E_UILC_${Date.now()}`
    await dialog.getByPlaceholder(/행사 제목/).fill(uniqueTitle)

    // 행사 마감일(필수 — server 91002) : 시작(+7) 이전 +5일. DatePicker 는 날짜 클릭 즉시 반영·닫힘
    const deadline = addDays(new Date(), 5)
    await dialog.getByRole('button', { name: 'YYYY.MM.DD' }).first().click()
    const dlGrid = page.getByRole('grid', {
      name: new RegExp(`${deadline.getMonth() + 1}월 ${deadline.getFullYear()}`),
    })
    await expect(dlGrid).toBeVisible({ timeout: 10_000 })
    await dlGrid.getByRole('button', { name: koreanDayAriaLabel(deadline) }).click()
    // DatePicker applyOnSelect=false → 날짜는 temp, 「YYYY.MM.DD 선택」 버튼으로 커밋
    await page.getByRole('button', { name: /^\d{4}\.\d{2}\.\d{2} 선택$/ }).click()
    await dlGrid.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {})

    const locationInput = dialog.getByPlaceholder('행사 위치를 검색해 주세요.')
    await locationInput.fill('서울특별시청')
    const suggestion = dialog.locator('[cmdk-item]').first()
    await expect(suggestion).toBeVisible({ timeout: 20_000 })
    await suggestion.click()
    await expect(dialog.locator('iframe')).toBeVisible({ timeout: 25_000 })

    await dialog.getByPlaceholder('담당자명 입력').fill('E2E담당')
    await dialog.getByPlaceholder('담당자 연락처 입력').fill('010-1234-5678')
    await dialog.getByPlaceholder('담당자 연락처 입력').press('Tab')

    const registerBtn = dialog.getByRole('button', { name: '등록', exact: true })
    await expect(registerBtn).toBeEnabled({ timeout: 15_000 })

    const insertResponse = page.waitForResponse(
      (resp) => resp.url().includes('/event/insertEvent') && resp.request().method() === 'POST',
      { timeout: 30_000 },
    )
    await dialog.getByText('추가 설정').click()
    await registerBtn.click()

    const resp = await insertResponse
    expect(resp.status()).toBe(200)
    const created = (await resp.json()) as { success?: boolean; data?: { eventCode?: string } }
    expect(created.success, '행사 생성 실패(서버 검증 에러)').toBe(true)
    createdEventCode = created.data?.eventCode ?? ''
    expect(createdEventCode.length).toBeGreaterThan(0)

    // 등록 성공 alert(있으면) 확인 → 모달 닫힘 (useInsertEvent 가 alert.success 후 close)
    const okBtn = page.getByRole('button', { name: '확인' }).last()
    if (await okBtn.isVisible({ timeout: 6_000 }).catch(() => false)) {
      await okBtn.click().catch(() => {})
    }

    // ── ② 목록에 노출 확인 (모달 닫힘 후 목록 invalidate → 최신 행사 상단 노출) ──
    await expect(dialog).not.toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(1500) // 목록 재조회 대기
    await expect(page.getByText(uniqueTitle).first()).toBeVisible({ timeout: 15_000 })

    // ③ 정리는 afterAll teardown 에서 수행 (createdEventCode 사용)
    console.log(`[ui-lifecycle] created=${createdEventCode} title=${uniqueTitle} → teardown 에서 삭제`)
  })
})
