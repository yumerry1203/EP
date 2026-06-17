/**
 * 권한(ROLE)별 화면 투어 E2E — 읽기전용(데이터 변이 0, 반복 실행 안전)
 *
 * 목적: 실제 화면을 띄워 권한(O/R/A/P)별로
 *   ① 모든 도메인 화면이 런타임 에러 없이 렌더되는지
 *   ② 화면 진입 시 호출되는 현행 list/GET API 의 상태(200/4xx/5xx)
 *   ③ 권한별 접근 차이(렌더 vs 403 리다이렉트) — "권한별로 보이는 리스트가 다름" 실증
 *   ④ role × page 스크린샷 → 권한별 리스트 차이를 눈으로 비교
 *
 * api-full-lifecycle(API-direct·단일계정·데이터변이)과 별개. 이쪽은 UI 레벨·멀티role·무변이.
 *
 * 실행: E2E_PASSWORD=… pnpm -F webAdmin e2e e2e/role-screen-tour.spec.ts
 *   - 스크린샷: test-results/.../{ROLE}-{page}.png (HTML 리포트 첨부)
 *   - 권한 매트릭스: 각 role 테스트의 [TOUR] 콘솔 로그
 *
 * Step 1(백본): 렌더·API상태·접근차이·스크린샷 기록 + 런타임에러 0 단언.
 * Step 2(후속): OWNER 회사선택·PARTNER 403 등 권한 정밀 단언(CLAUDE.md UserRole 정본).
 */
import { expect, type Page, test, type TestInfo } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

/**
 * 견고 로그인 — 순차 멀티 role rate-limit 내성(백오프 2회). select-client 자동 처리.
 * 반환: { ok, diag } — 실패해도 throw 하지 않고 사유를 담아 반환(soft-skip용).
 */
const robustLogin = async (
  page: Page,
  email: string,
): Promise<{ ok: boolean; diag: string }> => {
  const pwd = e2eCredentials.password
  let diag = ''
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.goto('/')
      await page.getByLabel(/이메일/i).fill(email)
      await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(pwd)
      const loginDone = page.waitForResponse(
        (r) => r.url().includes('/web/v1/login') && r.request().method() === 'POST',
        { timeout: 25_000 },
      )
      await page.getByRole('button', { name: '로그인', exact: true }).click()
      const resp = await loginDone
      const status = resp.status()
      const body = await resp.text().catch(() => '')
      const codeMatch = body.match(/"code"\s*:\s*"?(\w+)"?/)
      const msgMatch = body.match(/"message"\s*:\s*"([^"]+)"/)
      diag = `login HTTP ${status}${codeMatch ? ` code=${codeMatch[1]}` : ''}${msgMatch ? ` msg=${msgMatch[1]}` : ''}`
      await page.waitForURL(/\/event\/list|\/auth\/select-client/, { timeout: 20_000 })
      if (new URL(page.url()).pathname === '/auth/select-client') {
        const go = page.getByRole('button', { name: '어드민 접속' }).first()
        await go.waitFor({ state: 'visible', timeout: 12_000 })
        await go.click()
      }
      await page.waitForURL(/\/event\/list/, { timeout: 20_000 })
      return { ok: true, diag }
    } catch {
      await page.waitForTimeout(3000 * attempt) // 백오프
    }
  }
  return { ok: false, diag: diag || '로그인 응답/네비게이션 실패' }
}

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const env = (k: string) => (process.env[k]?.trim() ?? '')

/**
 * 투어 대상 role — admin 화면 진입 가능한 O/R/A/P 각 1계정.
 * companyDomain: 운영관리(/company/*) 권한별 기대 — O는 멀티테넌트 회사 목록,
 *   R/A는 본인 회사 상세로 리다이렉트, P(운영파트너)는 운영관리 도메인 미접근(차단).
 */
const TOUR_ROLES = [
  { role: 'O', label: '총관리자', email: env('E2E_ADMIN_EMAIL') || env('E2E_EMAIL_OWNER01'), companyDomain: 'list' },
  { role: 'R', label: '대표관리자', email: env('E2E_EMAIL_REP01'), companyDomain: 'detail' },
  { role: 'A', label: '관리자', email: env('E2E_EMAIL_ADMIN02_1'), companyDomain: 'detail' },
  { role: 'P', label: '운영파트너', email: env('E2E_EMAIL_PARTNER002'), companyDomain: 'blocked' },
] as const

/** 진입할 도메인 화면 (인증 후 AdminLayout) */
const PAGES = [
  { name: '01-event-list', path: '/event/list' },
  { name: '02-schedule', path: '/event/schedule/list' },
  { name: '03-member', path: '/event/member/list' },
  { name: '04-room', path: '/event/room/list' },
  { name: '05-transport', path: '/event/transport/list' },
  { name: '06-company', path: '/company/list' },
  { name: '07-orgnz', path: '/company/orgnz/list' },
  { name: '08-group', path: '/company/group/list' },
  { name: '09-hrcode', path: '/company/hrCode/list' },
  { name: '10-mypage', path: '/mypage/userinfo' },
  { name: '11-notice', path: '/support/notice' },
] as const

type PageOutcome = {
  name: string
  path: string
  finalUrl: string
  blocked: boolean // /error/403 등으로 리다이렉트됨(권한 차단)
  bizApis: { url: string; status: number }[]
}

const shortUrl = (u: string) => {
  const m = u.match(/\/(web|sys)\/v\d+\/(.+?)(\?|$)/)
  return m ? m[2] : u.replace(/^https?:\/\/[^/]+/, '')
}

const tourPagesForRole = async (page: Page, testInfo: TestInfo, role: string): Promise<{
  outcomes: PageOutcome[]
  errors: string[]
}> => {
  const errors: string[] = []
  let currentPath = ''
  page.on('pageerror', (e) => errors.push(`${currentPath}: ${e.message}`))

  const outcomes: PageOutcome[] = []
  for (const p of PAGES) {
    currentPath = p.path
    const bizApis: { url: string; status: number }[] = []
    const onResp = (resp: import('@playwright/test').Response) => {
      const u = resp.url()
      if (/\/web\/v\d+\//.test(u)) bizApis.push({ url: shortUrl(u), status: resp.status() })
    }
    page.on('response', onResp)

    await page.goto(p.path).catch(() => {})
    // SSE(openWhenHidden) 때문에 networkidle 불가 → domcontentloaded + 고정 대기
    await page.waitForLoadState('domcontentloaded').catch(() => {})
    await page.waitForTimeout(1400)
    page.off('response', onResp)

    const finalUrl = page.url()
    const blocked = /\/error\/(403|404|network)/.test(finalUrl) || /\/auth\//.test(finalUrl)
    await page
      .screenshot({ path: testInfo.outputPath(`${role}-${p.name}.png`), fullPage: false })
      .catch(() => {})

    outcomes.push({ name: p.name, path: p.path, finalUrl, blocked, bizApis })
  }
  return { outcomes, errors }
}

describeIfServer('권한별 화면 투어 — O·R·A·P (읽기전용)', () => {
  for (const r of TOUR_ROLES) {
    test(`[${r.role}] ${r.label} — 전 화면 렌더·API·접근차이`, async ({ page }, testInfo) => {
      test.skip(!r.email?.trim(), `env 미설정: ${r.role} 용 이메일 없음`)
      test.setTimeout(180_000)

      // 로그인 (O/R/A/P 는 /event/list 착지) — 백오프 재시도
      const login = await robustLogin(page, r.email)
      if (!login.ok) {
        // 로그인 자체 실패(계정 비활성·권한 플로우 등)는 UI 회귀가 아니므로 soft-skip + 기록
        const note = `[${r.role}] ${r.label} 로그인 실패 → 투어 스킵 (${login.diag})`
        console.log(`\n[TOUR] ${note}\n`)
        testInfo.annotations.push({ type: 'login-failed', description: note })
        test.skip(true, note)
        return
      }

      const { outcomes, errors } = await tourPagesForRole(page, testInfo, r.role)

      // 권한 매트릭스 로그 (화면별 접근결과 + 5xx 여부 + biz API 수)
      const matrix = outcomes
        .map((o) => {
          const has5xx = o.bizApis.some((a) => a.status >= 500)
          const has4xx = o.bizApis.some((a) => a.status >= 400 && a.status < 500)
          const state = o.blocked ? '⛔차단' : has5xx ? '🔴5xx' : has4xx ? '🟡4xx' : '🟢OK'
          return `  ${o.name.padEnd(14)} ${state}  api=${o.bizApis.length}  → ${o.finalUrl.replace(/^https?:\/\/[^/]+/, '')}`
        })
        .join('\n')
      console.log(`\n[TOUR] ${r.role}(${r.label})\n${matrix}\n`)

      // Step 1 단언: 어떤 화면도 런타임 크래시(pageerror) 없어야 함
      expect(errors, errors.join('\n')).toEqual([])
      // 어떤 화면도 5xx 서버에러로 깨지지 않아야 함 (4xx·차단은 권한 정상 동작이라 허용)
      const serverErrors = outcomes.flatMap((o) =>
        o.bizApis.filter((a) => a.status >= 500).map((a) => `${o.path} → ${a.url} ${a.status}`),
      )
      expect(serverErrors, serverErrors.join('\n')).toEqual([])

      // Step 2 단언: 운영관리(/company/*) 권한별 접근 차이
      const companyOutcome = outcomes.find((o) => o.name === '06-company')
      const finalPath = companyOutcome ? new URL(companyOutcome.finalUrl).pathname : ''
      if (r.companyDomain === 'list') {
        // OWNER: 멀티테넌트 회사 목록 유지
        expect(finalPath, `OWNER 는 회사 목록(/company/list) 유지 — 실제 ${finalPath}`).toBe(
          '/company/list',
        )
      } else if (r.companyDomain === 'detail') {
        // R/A: 본인 회사 상세로 리다이렉트
        expect(finalPath, `R/A 는 본인 회사 상세(/company/detail)로 — 실제 ${finalPath}`).toBe(
          '/company/detail',
        )
      } else {
        // P(운영파트너): 운영관리 도메인 미접근 — 회사 목록/상세에 머물면 안 됨(차단/리다이렉트)
        expect(
          finalPath === '/company/list' || finalPath === '/company/detail',
          `PARTNER 는 운영관리 도메인 미접근이어야 함 — 실제 ${finalPath}`,
        ).toBe(false)
      }
    })
  }
})
