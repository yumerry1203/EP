/**
 * 헤더 조직 전환 E2E
 * - `E2E_MULTI_CLIENT_EMAIL` + `E2E_PASSWORD` + 어드민 진입 가능(O/R/A/P) 회사 2건 이상일 때만 실질 검증
 * - 헤더 콤보는 clientList 를 무필터 노출(U 회사 포함) — U 회사로 전환하면 어드민에서
 *   /auth/result/access 로 이탈하므로, getUserContext 의 회사별 userRole 로 **어드민 가능 회사만 타겟팅**한다.
 * - 자격: `e2e/.env.local` — `playwright.config.ts` 주입
 */
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { loginAdminAndCapture } from './fixtures/uiEventHelpers'

const ADMIN_CAPABLE_ROLES = new Set(['O', 'R', 'A', 'P'])

/**
 * 멀티 회사 계정 로그인 + 어드민 진입 가능한 "다른 회사" 라벨 산출.
 * - 회사별 role: getMyInfo.clientList.userRole (getUserContext clientList 에는 userRole 이 없음 — 서버 실응답 기준)
 * - 콤보 라벨: getUserContext.clientList.clientName (getMyInfo 의 affiliationName 은 "회사 > 조직" 합성이라 부적합)
 * @returns 전환 대상 회사명 (없으면 null — 호출부 skip)
 */
const loginAndFindAdminCapableTarget = async (
  page: Page,
  request: import('@playwright/test').APIRequestContext
): Promise<string | null> => {
  const { accessToken, apiBaseUrl } = await loginAdminAndCapture(page, {
    email: e2eCredentials.multiClientEmail,
    password: e2eCredentials.password,
  })
  if (!accessToken) return null
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const post = async (endpoint: string) => {
    const resp = await request
      .post(`${apiBaseUrl}${endpoint}`, { headers, data: {} })
      .catch(() => null)
    return resp && resp.status() === 200 ? (await resp.json()).data : null
  }
  const ctx = (await post('/session/getUserContext')) as {
    currentClient?: { clientNo: number }
    clientList?: { clientNo: number; clientName: string }[]
  } | null
  const myInfo = (await post('/mypage/getMyInfo')) as {
    clientList?: { clientNo: number; userRole: string }[]
  } | null
  if (!ctx || !myInfo) return null
  const currentClientNo = ctx.currentClient?.clientNo
  const roleByClientNo = new Map((myInfo.clientList ?? []).map((c) => [c.clientNo, c.userRole]))
  const target = (ctx.clientList ?? []).find(
    (c) =>
      c.clientNo !== currentClientNo &&
      ADMIN_CAPABLE_ROLES.has(roleByClientNo.get(c.clientNo) ?? '')
  )
  return target?.clientName ?? null
}

/** 헤더 콤보에서 라벨로 옵션 선택 */
const pickOrgOptionByLabel = async (page: Page, label: string): Promise<void> => {
  const headerCombo = page.locator('header').getByRole('combobox').first()
  await expect(headerCombo).toBeVisible({ timeout: 20_000 })
  await expect(headerCombo).toBeEnabled()
  await headerCombo.click()

  // SelectBox(cmdk)는 Portal `dialog` + listbox — 트리거와 다른 루트에 붙음
  const orgPanel = page.getByRole('dialog')
  await expect(orgPanel).toBeVisible({ timeout: 10_000 })
  await orgPanel.getByRole('option', { name: label, exact: true }).first().click()
}

test.describe('헤더 조직 전환', () => {
  test('getUserContext 429 복구: 재시도 후 조직 전환이 완료된다', async ({ page, request }) => {
    test.skip(
      !hasE2ePassword() || !e2eCredentials.multiClientEmail,
      'E2E_PASSWORD·E2E_MULTI_CLIENT_EMAIL 필요'
    )

    const targetLabel = await loginAndFindAdminCapableTarget(page, request)
    test.skip(!targetLabel, '어드민 진입 가능한 다른 회사 없음 (멀티 회사 데이터 필요)')

    // 세션 hydrate 이후부터만 가로막음 — 로그인 직전 429 시 초기 라우팅이 깨짐
    let getUserContextCallCount = 0
    await page.route('**/session/getUserContext', async (route) => {
      getUserContextCallCount++
      if (getUserContextCallCount <= 2) {
        await route.fulfill({
          status: 429,
          body: JSON.stringify({ success: false, message: 'Too Many Requests' }),
        })
      } else {
        await route.continue()
      }
    })

    await pickOrgOptionByLabel(page, targetLabel as string)

    // 재시도 백오프(1s + 2s) + 여유 — 총 35초 내 완료 기대
    await expect(page).toHaveURL(/\/event\/list/, { timeout: 35_000 })
    const headerCombo = page.locator('header').getByRole('combobox').first()
    await expect(headerCombo).toBeEnabled({ timeout: 10_000 })

    const failDialog = page.getByRole('alertdialog').filter({
      hasText: /조직 전환에 실패/i,
    })
    await expect(failDialog).toHaveCount(0)
  })

  test('멀티 조직 계정이면 다른 조직 선택 후에도 /event/list 에 머무른다', async ({
    page,
    request,
  }) => {
    test.skip(
      !hasE2ePassword() || !e2eCredentials.multiClientEmail,
      'E2E_PASSWORD·E2E_MULTI_CLIENT_EMAIL 필요'
    )

    const targetLabel = await loginAndFindAdminCapableTarget(page, request)
    test.skip(!targetLabel, '어드민 진입 가능한 다른 회사 없음 (멀티 회사 데이터 필요)')

    await pickOrgOptionByLabel(page, targetLabel as string)

    await expect(page).toHaveURL(/\/event\/list/, { timeout: 25_000 })
    const headerCombo = page.locator('header').getByRole('combobox').first()
    await expect(headerCombo).toBeEnabled({ timeout: 25_000 })

    const failDialog = page.getByRole('alertdialog').filter({
      hasText: /조직 전환에 실패/i,
    })
    await expect(failDialog).toHaveCount(0)

    // 전환 후에도 어드민 컨텍스트 유지 (U 회사로 빠지면 /auth/result/access 로 이탈)
    await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({
      timeout: 15_000,
    })
  })
})
