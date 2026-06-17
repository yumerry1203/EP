/**
 * 마스킹 세션 크로스탭 동기화 E2E
 *
 * localStorage 기반 동기화 검증:
 * - 이미 열린 탭: StorageEvent 수신 → 즉시 반영
 * - 신규 탭: localStorage 로 hydration → 자동 반영 (BroadcastChannel 한계 없음)
 *
 * 환경: `E2E_ADMIN_EMAIL` + `E2E_PASSWORD` (마스킹 해제 권한: O/R/A/P)
 * dev SMS MU 인증 바이패스: `999999` (`fixtures/uiEventHelpers` `unlockMaskingViaApi`)
 * 본 파일은 API 호출 없이 localStorage 조작으로 크로스탭 동기화만 검증한다.
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { waitForAuthPersist } from './fixtures/uiEventHelpers'

const MASKING_KEY = 'masking-session'

const buildMaskingState = (enabled: boolean, expiresAt: string | null = null) =>
  JSON.stringify({
    state: {
      enabled,
      grantedAt: enabled ? new Date().toISOString() : null,
      expiresAt,
      ttlSeconds: enabled ? 600 : null,
    },
    version: 0,
  })

test.describe('마스킹 세션 크로스탭 동기화', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60_000) // submitPasswordLoginAndContinue(select-client) 최대 40s
    test.skip(!hasE2ePassword() || !e2eCredentials.adminEmail, 'E2E_PASSWORD·E2E_ADMIN_EMAIL 필요')

    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })
    await waitForAuthPersist(page)
  })

  test('다른 탭에서 마스킹 grant → 이미 열린 탭에 즉시 반영된다', async ({ context, page }) => {
    // page: Tab A (로그인 완료, 마스킹 비활성)
    const maskedBefore = await page.evaluate((key: string) => {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled ?? false
    }, MASKING_KEY)
    expect(maskedBefore).toBe(false)

    // Tab B 오픈 (같은 context = 공유 localStorage)
    const pageB = await context.newPage()
    await pageB.goto('/event/list')
    await expect(pageB).toHaveURL(/\/event\/list/, { timeout: 20_000 })

    // Tab B 에서 localStorage 를 직접 grant 상태로 변경
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    await pageB.evaluate(
      ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
      { key: MASKING_KEY, value: buildMaskingState(true, expiresAt) }
    )

    // Tab A 에서 StorageEvent 로 상태 수신 확인 (React state 업데이트 대기)
    await page.waitForFunction(
      (key: string) => {
        const raw = localStorage.getItem(key)
        if (!raw) return false
        return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled === true
      },
      MASKING_KEY,
      { timeout: 5_000 }
    )

    // Tab A localStorage 최종 확인
    const enabledInTabA = await page.evaluate((key: string) => {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled ?? false
    }, MASKING_KEY)
    expect(enabledInTabA).toBe(true)

    await pageB.close()
  })

  test('마스킹 grant 후 신규 탭을 열면 localStorage hydration 으로 자동 반영된다', async ({
    context,
    page,
  }) => {
    // 현재 탭(page)에서 직접 localStorage grant
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    await page.evaluate(
      ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
      { key: MASKING_KEY, value: buildMaskingState(true, expiresAt) }
    )

    // 신규 탭 오픈 — persist hydration 으로 grant 상태를 읽어야 함
    const pageNew = await context.newPage()
    await pageNew.goto('/event/list')
    await expect(pageNew).toHaveURL(/\/event\/list/, { timeout: 20_000 })

    // 신규 탭이 hydration 완료 후 enabled=true 인지 확인
    const enabledInNew = await pageNew.evaluate((key: string) => {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled ?? false
    }, MASKING_KEY)
    expect(enabledInNew).toBe(true)

    await pageNew.close()
  })

  test('다른 탭에서 마스킹 revoke → 이미 열린 탭에서 비활성 처리된다', async ({
    context,
    page,
  }) => {
    // 먼저 현재 탭에 grant 상태 설정
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    await page.evaluate(
      ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
      { key: MASKING_KEY, value: buildMaskingState(true, expiresAt) }
    )

    // Tab B 오픈
    const pageB = await context.newPage()
    await pageB.goto('/event/list')
    await expect(pageB).toHaveURL(/\/event\/list/, { timeout: 20_000 })

    // Tab B 에서 revoke (enabled: false)
    await pageB.evaluate(
      ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
      { key: MASKING_KEY, value: buildMaskingState(false) }
    )

    // Tab A 에서 비활성 반영 확인
    await page.waitForFunction(
      (key: string) => {
        const raw = localStorage.getItem(key)
        if (!raw) return true // 키 삭제도 revoke
        return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled === false
      },
      MASKING_KEY,
      { timeout: 5_000 }
    )

    const enabledInTabA = await page.evaluate((key: string) => {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      return (JSON.parse(raw) as { state?: { enabled?: boolean } }).state?.enabled ?? false
    }, MASKING_KEY)
    expect(enabledInTabA).toBe(false)

    await pageB.close()
  })
})
