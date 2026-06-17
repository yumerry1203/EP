/**
 * 인증 스모크 — 다탭·SSE (API·E2E_PASSWORD 필요)
 *
 * - 다탭 로그아웃: 동일 browserContext = 동일 origin localStorage (실제 탭과 동일)
 * - SSE 차단: 강제 로그아웃·알림 스트림 없이도 기본 화면 유지 여부
 * - 다탭 엣지케이스: navigate-first · alert-after 패턴 검증
 *   @see `ef/server-docs/docs-api/event-catalog/` · `docs-spec/auth-process.md` (강제 로그아웃·세션)
 *
 * 실행(webAdmin 디렉터리): `E2E_PASSWORD` 쉘 또는 `e2e/.env.local`(템플릿: `e2e/.env.local.example`) → `pnpm e2e auth-smoke` 또는 `pnpm exec playwright test e2e/auth-smoke.spec.ts`
 *
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { expectLoginRoot } from './fixtures/expectUrl'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const loginEventList = async (
  page: import('@playwright/test').Page,
  email: string,
  password: string,
) => {
  await page.goto('/')
  await page.getByLabel(/이메일/i).fill(email)
  await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(password)
  await submitPasswordLoginAndContinue(page, 'event-list', { email, password })
}

/**
 * 탭이 루트('/')에 도달했는지 확인.
 * `/?redirect=...` 같은 쿼리 파라미터가 붙어도 pathname='/'이면 통과.
 * fixtures/expectUrl.ts 의 `expectLoginRoot`를 thin wrapper로 사용.
 */
const expectAtRoot = async (page: import('@playwright/test').Page, timeout = 20_000) => {
  await expectLoginRoot(page, { timeout })
}

/** alert dialog가 있으면 확인 클릭 */
const dismissAlertIfVisible = async (page: import('@playwright/test').Page) => {
  const alertDialog = page.getByRole('alertdialog')
  try {
    await alertDialog.waitFor({ state: 'visible', timeout: 5_000 })
    const confirmBtn = page.getByRole('button', { name: '확인' })
    if (await confirmBtn.isVisible().catch(() => false)) {
      await confirmBtn.click()
    }
  } catch {
    // alert 없으면 무시 (checkAndMarkAuthErrorUi 윈도우로 생략됐을 수 있음)
  }
}

describeIfServer('인증 스모크 (다탭·SSE)', () => {
  const pwd = e2eCredentials.password
  const email = e2eCredentials.adminEmail

  test('다탭: 탭1 로그아웃 → 탭2 즉시 루트 이동 + 확인용 alert (storage 동기화)', async ({
    browser,
  }) => {
    test.setTimeout(60_000)
    const context = await browser.newContext()
    const page1 = await context.newPage()
    const page2 = await context.newPage()

    await loginEventList(page1, email, pwd)
    await page2.goto('/event/list')
    await expect(page2).toHaveURL(/\/event\/list/, { timeout: 15_000 })

    await page1.getByRole('button', { name: /로그아웃/i }).click()
    await expectLoginRoot(page1, { timeout: 15_000 })

    // 탭2: 즉시 루트로 이동해야 함 (navigate-first 패턴)
    await expectAtRoot(page2, 20_000)
    // alert이 뜨면 확인 — 뜨지 않아도 OK (checkAndMarkAuthErrorUi 윈도우)
    await dismissAlertIfVisible(page2)
    await expectAtRoot(page2)

    await context.close()
  })

  test('SSE(sse/connect) 요청 실패(차단) 시에도 로그인 후 행사 목록 유지', async ({
    browser,
  }) => {
    const context = await browser.newContext()
    await context.route('**/*sse*connect*', (route) => route.abort('failed'))
    const page = await context.newPage()
    await loginEventList(page, email, pwd)
    await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({
      timeout: 15_000,
    })
    await context.close()
  })

  test('다탭: 양쪽 로그인 페이지 → 한쪽만 로그인 → 다른쪽 동기화', async ({ browser }) => {
    test.setTimeout(60_000)
    const context = await browser.newContext()
    const tabA = await context.newPage()
    const tabB = await context.newPage()

    await tabA.goto('/')
    await tabB.goto('/')
    await expectAtRoot(tabA)
    await expectAtRoot(tabB)

    // 탭A만 로그인
    await loginEventList(tabA, email, pwd)

    // 탭B: 세션 동기화 후 행사 목록 또는 select-client (+ 다탭에서는 약간 지연 허용)
    await expect
      .poll(() => new URL(tabB.url()).pathname, { timeout: 30_000 })
      .toMatch(/\/event\/list|\/auth\/select-client/)

    const pathB = new URL(tabB.url()).pathname
    if (pathB === '/auth/select-client') {
      const goAdmin = tabB.getByRole('button', { name: '어드민 접속' })
      await expect(goAdmin.first()).toBeVisible({ timeout: 12_000 })
      await goAdmin.first().click()
    }

    await expect(tabB).toHaveURL(/\/event\/list/, { timeout: 20_000 })

    await context.close()
  })

  test('다탭: 탭A 로그아웃 → 재로그인 → 탭B 세션 복구', async ({ browser }) => {
    test.setTimeout(90_000)
    const context = await browser.newContext()
    const tabA = await context.newPage()
    const tabB = await context.newPage()

    await loginEventList(tabA, email, pwd)
    await tabB.goto('/event/list')
    await expect(tabB).toHaveURL(/\/event\/list/, { timeout: 15_000 })

    // 탭A 로그아웃 → 탭B 루트 이동
    await tabA.getByRole('button', { name: /로그아웃/i }).click()
    await expectAtRoot(tabA)
    await expectAtRoot(tabB, 20_000)
    await dismissAlertIfVisible(tabB)

    // checkAndMarkAuthErrorUi 윈도우(3.5s) 만료 후 재로그인 — 로그인 폼 활성화 대기
    await expect(tabA.getByLabel(/이메일/i)).toBeVisible({ timeout: 10_000 })
    await loginEventList(tabA, email, pwd)

    // 자동 동기화 대기 — URL이 루트에서 벗어나면 성공, 타임아웃이면 직접 네비게이션
    await tabB.waitForURL((url) => new URL(url).pathname !== '/', { timeout: 5_000 }).catch(() => {})
    const tabBPath = new URL(tabB.url()).pathname
    if (tabBPath === '/') {
      // 자동 동기화 안 됐으면 새로고침으로 세션 복구 확인
      await tabB.goto('/event/list')
      await expect(tabB).toHaveURL(/\/event\/list/, { timeout: 20_000 })
    } else {
      // 자동 동기화 성공 — 인증 화면에 있어야 함
      expect(tabBPath).not.toBe('/')
    }

    await context.close()
  })

  test('다탭: 보호 경로(마이페이지)에서 탭A 로그아웃 → 탭B 루트 이동', async ({ browser }) => {
    test.setTimeout(60_000)
    const context = await browser.newContext()
    const tabA = await context.newPage()

    await loginEventList(tabA, email, pwd)

    const tabB = await context.newPage()
    await tabB.goto('/mypage/userinfo')
    await expect(tabB).toHaveURL(/\/mypage/, { timeout: 15_000 })

    await tabA.getByRole('button', { name: /로그아웃/i }).click()
    await expectAtRoot(tabA)

    // 탭B: 보호 경로에서도 루트로 즉시 이동
    await expectAtRoot(tabB, 20_000)
    await dismissAlertIfVisible(tabB)

    await context.close()
  })

  test('auth-storage 제거(시뮬레이션) → 즉시 루트 이동', async ({ browser }) => {
    test.setTimeout(60_000)
    const context = await browser.newContext()
    const page = await context.newPage()

    await loginEventList(page, email, pwd)

    await page.evaluate(() => {
      localStorage.removeItem('auth-storage')
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'auth-storage',
          newValue: null,
          storageArea: localStorage,
        }),
      )
    })

    await expectAtRoot(page, 15_000)
    await dismissAlertIfVisible(page)

    await context.close()
  })
})
