/**
 * Playwright E2E 테스트 설정
 * - `pnpm e2e` (fe 루트) / `webAdmin`에서 `pnpm e2e`
 * - Vite(8001)는 webServer로 기동, 이미 `pnpm dev:admin`으로 떠 있으면 재사용(reuseExistingServer)
 * - API: VITE_API_BASE_URL (dev 게이트웨이)
 * - E2E: `e2e/.env.local`에서 `KEY=VALUE` 로드(쉘에 없을 때만). 예시는 `e2e/.env.local.example`
 * - 필수: `E2E_PASSWORD`. 선택: `E2E_ADMIN_EMAIL`, `E2E_USER_EMAIL`, `E2E_MULTI_CLIENT_EMAIL` (`e2e/fixtures/e2eCredentials.ts`; 멀티는 `org-switch.spec.ts` 헤더 전환)
 * - 산출물(둘 다 `e2e/`, .gitignore): `e2e/test-results` — trace·스크린샷 등, `e2e/playwright-report` — HTML 리포트
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { defineConfig, devices } from '@playwright/test'

const __dirname = dirname(fileURLToPath(import.meta.url))
const loadE2eEnvLocal = (): void => {
  const p = resolve(__dirname, 'e2e/.env.local')
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))
      val = val.slice(1, -1)
    if (key && process.env[key] === undefined) process.env[key] = val
  }
}
loadE2eEnvLocal()

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  // 로컬 1회 재시도 — 풀스위트 누적 로그인 레이트리밋성 flake 완화 + on-first-retry trace 확보
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? undefined : 1,
  outputDir: 'e2e/test-results',
  reporter: [['html', { outputFolder: 'e2e/playwright-report' }]],
  use: {
    baseURL: 'http://localhost:8001',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:8001',
    timeout: 120_000,
    // 로컬: 이미 8001에서 dev 중이면 그대로 사용, CI: 매번 클린 기동
    reuseExistingServer: !process.env.CI,
  },
  // 60초 — beforeEach 로그인의 레이트리밋 재시도(continueAfterLogin 15초 대기 + 재로그인)가 작동할 여유 확보
  timeout: 60000,
  expect: { timeout: 5000 },
})
