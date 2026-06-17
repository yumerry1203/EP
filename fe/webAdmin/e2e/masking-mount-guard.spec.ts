/**
 * 마스킹 인증 마운트 가드 E2E
 *
 * 보호 페이지/팝업 진입 시 가드 훅이 글로벌 인증 팝업을 자동 트리거하고,
 * 미인증 상태에서는 폼 필드가 disabled 처리되는지 검증한다.
 *
 * 실제 SMS 인증은 e2e 환경에서 통과시키기 어려우므로
 * localStorage 를 직접 조작해 마스킹 세션 상태만 가정하고 UI 반응을 검증한다.
 * (`masking-cross-tab.spec.ts` 와 동일 패턴)
 *
 * 환경: `E2E_ADMIN_EMAIL` + `E2E_PASSWORD` (마스킹 해제 권한: O/R/A/P)
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { unlockMaskingViaApi } from './fixtures/uiEventHelpers'

// entities/masking/store.ts MASKING_SESSION_STORAGE_KEY 와 동일한 값
const MASKING_KEY = 'masking-session'

const writeMaskingState = (enabled: boolean, ttlMs = 10 * 60 * 1000) => {
  const expiresAt = enabled ? new Date(Date.now() + ttlMs).toISOString() : null
  return JSON.stringify({
    state: {
      enabled,
      grantedAt: enabled ? new Date().toISOString() : null,
      expiresAt,
      ttlSeconds: enabled ? Math.floor(ttlMs / 1000) : null,
    },
    version: 0,
  })
}

test.describe('마스킹 인증 마운트 가드', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!hasE2ePassword() || !e2eCredentials.adminEmail, 'E2E_PASSWORD·E2E_ADMIN_EMAIL 필요')

    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })

    // 깨끗한 시작: 마스킹 비활성 보장
    await page.evaluate((key: string) => localStorage.removeItem(key), MASKING_KEY)
  })

  test('회사 상세 페이지 — 마스킹 미인증 시 폼 필드 전체 disabled', async ({ page }) => {
    // 회사 목록 → 첫 행 클릭으로 상세 진입(또는 URL 직접 — clientNo 가 있는 경로 가정)
    await page.goto('/company/list')

    // 첫 회사 카드/행 선택. 그리드 UI 가 page 내 첫 링크/버튼 형태
    const firstCompany = page.locator('[data-testid="company-list-row"]').first()
    if (await firstCompany.count()) {
      await firstCompany.click()
    } else {
      test.skip(true, '회사 목록에 진입 가능한 항목 없음 (테스트 데이터 부족)')
    }

    await expect(page).toHaveURL(/\/company\/detail/)

    // 폼이 마운트되면 fieldset disabled 로 인해 input 들이 disabled
    const repTelInput = page.locator('#repTelNo')
    await expect(repTelInput).toBeVisible()
    await expect(repTelInput).toBeDisabled()

    // 수정 버튼도 disabled (fieldset disabled 상속 — CSS selector로 접근)
    const submitBtn = page.locator('fieldset button', { hasText: '수정' })
    await expect(submitBtn).toBeDisabled()

    // 목록보기 버튼은 fieldset 밖이라 (O 권한일 때) 활성
    const listBtn = page.getByRole('button', { name: '목록보기' })
    if (await listBtn.count()) {
      await expect(listBtn).toBeEnabled()
    }
  })

  test('회사 상세 — 마스킹 인증 후 폼 활성화 (SMS 999999 bypass)', async ({ page, request }) => {
    // 1) API unlock 시도 (SMS 999999 bypass) — rate limit 시 localStorage 주입으로 fallback
    const accessToken = (await page.evaluate(() => localStorage.getItem('auth-access-token'))) ?? ''
    let apiOrigin = ''
    const captureOrigin = (req: import('@playwright/test').Request) => {
      if (apiOrigin) return
      const m = req.url().match(/^(https?:\/\/[^/]+)\/web\/v\d+\//)
      if (m) apiOrigin = m[1]
    }
    page.on('request', captureOrigin)
    // event-list에서 이미 요청 발생했으므로 캡처 완료돼 있을 수 있음
    await page.waitForTimeout(200)
    page.off('request', captureOrigin)

    if (apiOrigin && accessToken) {
      const unlocked = await unlockMaskingViaApi(request, `${apiOrigin}/web/v1`, accessToken)
      if (!unlocked) {
        // rate limit 시 localStorage 주입으로 폼 활성화 검증
        await page.evaluate(
          ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
          { key: MASKING_KEY, value: writeMaskingState(true) }
        )
      }
    } else {
      // apiOrigin 캡처 실패 시 localStorage 주입
      await page.evaluate(
        ({ key, value }: { key: string; value: string }) => localStorage.setItem(key, value),
        { key: MASKING_KEY, value: writeMaskingState(true) }
      )
    }

    await page.goto('/company/list')
    const firstCompany = page.locator('[data-testid="company-list-row"]').first()
    if (await firstCompany.count()) {
      await firstCompany.click()
    } else {
      test.skip(true, '회사 목록에 진입 가능한 항목 없음 (테스트 데이터 부족)')
    }
    await expect(page).toHaveURL(/\/company\/detail/)

    const repTelInput = page.locator('#repTelNo')
    await expect(repTelInput).toBeVisible()
    await expect(repTelInput).toBeEnabled()

    const submitBtn = page.locator('fieldset button', { hasText: '수정' })
    await expect(submitBtn).toBeEnabled()
  })
})
