/**
 * 회원가입 E2E 테스트 (기본 플로우 검증)
 * - 실행 전: `pnpm dev:admin`(또는 webServer 자동 기동)
 * - E2E_PASSWORD 불필요(공개 가입 UI만)
 * - 서비스 신청 가입 경로: /auth/sign-up-choice → /auth/business-info → /auth/sign-up
 */
import { expect, test } from '@playwright/test'

test.describe('회원가입', () => {
  test('회원가입 유형 선택 페이지가 렌더링된다', async ({ page }) => {
    await page.goto('/auth/sign-up-choice')
    await expect(page.getByRole('heading', { name: '서비스 신청하기' })).toBeVisible()
  })

  test('서비스 신청 시 사업자 정보 입력으로 이동한다', async ({ page }) => {
    await page.goto('/auth/sign-up-choice')
    // SignUpChoice — 카드 진입은 <button type="button"> (`@/features/auth/signup/ui/SignUpChoice`)
    await page.getByRole('button', { name: /서비스 신청하기/i }).click()

    await expect(page).toHaveURL(/\/auth\/business-info/)
    await expect(page.getByRole('heading', { name: '사업자 정보 입력' })).toBeVisible()
  })

  test('사업자 정보 입력 페이지의 주소 입력 인풋이 노출된다', async ({ page }) => {
    // 외부 Google Maps 의존성 차단 — 인풋 자체(텍스트 자동완성)는 정상 렌더되어야 함
    await page.route('**/maps.googleapis.com/**', (route) => route.abort())

    await page.goto('/auth/business-info')

    // GooglePlaceInput placeholder — 인라인 자동완성 인풋이 폼 안에 존재해야 함
    await expect(
      page.getByPlaceholder('도로명·건물명·지번으로 검색해 주세요.')
    ).toBeVisible({ timeout: 3000 })
  })

  test('회원가입 폼 페이지가 렌더링된다', async ({ page }) => {
    await page.goto('/auth/sign-up')
    await expect(page.getByLabel(/이름/i)).toBeVisible()
    await expect(page.getByLabel(/이메일/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /회원가입/i })).toBeVisible()
  })

  test('결과 페이지에서 브라우저 뒤로가기가 차단된다', async ({ page }) => {
    // addInitScript: beforeLoad 가드보다 먼저 sessionStorage 설정
    // variant는 서버 userRole codeId 기준('O'=총관리자, 'U'=참가자 등)
    await page.addInitScript(() => {
      sessionStorage.setItem('signup-completed', 'true')
    })
    await page.goto('/auth/result/O')
    await expect(page).toHaveURL(/\/auth\/result\/O/)

    // 브라우저 뒤로가기 — popstate 차단으로 URL이 유지되어야 함
    await page.goBack()
    await expect(page).toHaveURL(/\/auth\/result\/O/)
  })
})
