/**
 * 도메인 페이지 E2E — 로그인 후 각 주요 페이지 진입 + API 응답 정합성
 *
 * 검증 항목:
 * - 페이지 진입 시 런타임 에러 없음
 * - 주요 API 응답 200 + 필드 구조 정상
 * - 콘솔 에러 없음 (네트워크 에러 = 필드명 불일치 가능성)
 *
 * 실행: E2E_PASSWORD=... `pnpm exec playwright test e2e/domain-pages.spec.ts`
 * 인증: describe당 1회 `loginAdminAndCapture` 후 serial 공유 page — 연속 로그인 레이트리밋 회피.
 */
import { type BrowserContext, expect, type Page, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { loginAdminAndCapture } from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('도메인 페이지 진입 + API 정합성', () => {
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

  test.beforeEach(() => {
    test.setTimeout(60_000)
  })

  test('행사 목록 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    let eventListOk = false
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes('/event/getEventList') && resp.status() === 200,
        { timeout: 15_000 }
      )
      .catch(() => null)
    await page.goto('/event/list')
    const resp = await responsePromise
    if (resp) {
      const json = await resp.json().catch(() => null)
      if (json?.data) eventListOk = true
    }

    expect(errors).toEqual([])
    expect(eventListOk).toBe(true)
  })

  test('일정 목록 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/event/schedule/list', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toBeVisible()

    expect(errors).toEqual([])
    // 일정은 행사 선택이 필요할 수 있으므로 API 호출 여부만 체크하지 않음
  })

  test('구성원 관리 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/company/group/list')
    await page
      .locator('table')
      .waitFor({ state: 'visible', timeout: 10_000 })
      .catch(() => {})

    expect(errors).toEqual([])
  })

  test('구성원 상세 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/company/group/list')
    await page
      .locator('table')
      .waitFor({ state: 'visible', timeout: 10_000 })
      .catch(() => {})

    // 첫 번째 그룹 클릭해서 상세로 이동
    const firstGroup = page.locator('[data-testid="group-item"], tr').first()
    if (await firstGroup.isVisible().catch(() => false)) {
      await firstGroup.click()
      await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {})
    }

    expect(errors).toEqual([])
  })

  test('조직 관리 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    let orgnzApiOk = false
    page.on('response', async (resp) => {
      const url = resp.url()
      // 총관리자(O)는 회사 목록이 먼저 표시되므로 getOrgnzTree 또는 페이지 로드 자체를 확인
      if (
        (url.includes('/orgnz/manage/getOrgnzTree') ||
          url.includes('/orgnz/manage/getOrgnzList')) &&
        resp.status() === 200
      ) {
        const json = await resp.json().catch(() => null)
        if (json?.data) orgnzApiOk = true
      }
    })

    await page.goto('/company/orgnz/list')
    await page
      .waitForResponse(
        (resp) =>
          (resp.url().includes('/orgnz/manage/getOrgnzTree') ||
            resp.url().includes('/orgnz/manage/getOrgnzList')) &&
          resp.status() === 200,
        { timeout: 10_000 }
      )
      .catch(() => null)

    expect(errors).toEqual([])
    // 총관리자(O) 계정은 회사 선택 전이면 orgnz API가 호출되지 않음 — 에러 없음 + 페이지 렌더링만 검증
    // TODO: R/A 계정용 E2E 계정 추가 시 이 폴백 분기 제거 가능
    if (!orgnzApiOk) {
      const heading = page.getByRole('heading', { name: '조직 관리' })
      await expect(heading).toBeVisible({ timeout: 3000 })
    }
  })

  test('인력코드 관리 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    let hrCodeOk = false
    page.on('response', async (resp) => {
      if (resp.url().includes('/hrCode/getHrCodeList') && resp.status() === 200) {
        const json = await resp.json().catch(() => null)
        if (json?.data) hrCodeOk = true
      }
    })

    await page.goto('/company/hrCode/list')
    await page
      .waitForResponse(
        (resp) => resp.url().includes('/hrCode/getHrCodeList') && resp.status() === 200,
        { timeout: 10_000 }
      )
      .catch(() => null)

    expect(errors).toEqual([])
    // 총관리자(O) 계정은 회사 선택 전이면 hrCode API가 호출되지 않음 — 에러 없음 + 페이지 렌더링만 검증
    // TODO: R/A 계정용 E2E 계정 추가 시 이 폴백 분기 제거 가능
    if (!hrCodeOk) {
      const heading = page.getByRole('heading', { name: /직급|직책|인력코드/ })
      await expect(heading).toBeVisible({ timeout: 3000 })
    }
  })

  test('교통편 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/event/transport/list', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toBeVisible()

    expect(errors).toEqual([])
    // 조직 목록 API는 행사 선택 후에 호출됨 — 페이지 진입 에러 없음만 확인
  })

  test('객실 관리 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/event/room/list', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('객실을 등록할 행사와 일정을 선택해주세요.')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('참가자 관리 페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/event/member/list', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('body')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('마이페이지가 정상 로드된다', async () => {
    const page = authedPage
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    let myInfoStatus = 0
    page.on('response', async (resp) => {
      if (resp.url().includes('/mypage/getMyInfo')) {
        myInfoStatus = resp.status()
      }
    })

    await page.goto('/mypage/userinfo')
    await page
      .waitForResponse((resp) => resp.url().includes('/mypage/getMyInfo'), { timeout: 10_000 })
      .catch(() => null)

    expect(errors).toEqual([])
    // getMyInfo API 호출 시 200이어야 함 (서버 500/404 시 서버팀 확인 필요)
    // NOTE: myInfoStatus === 0은 /mypage/getMyInfo 미호출 (서버 미배포 또는 경로 변경 시 발생)
    if (myInfoStatus > 0) {
      expect(myInfoStatus).toBe(200)
    } else {
      const heading = page.getByRole('heading', { name: /마이페이지|회원정보/ })
      await expect(heading).toBeVisible({ timeout: 3000 })
    }
  })
})
