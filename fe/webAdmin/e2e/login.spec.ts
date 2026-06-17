/**
 * 로그인 E2E (UI만, E2E_PASSWORD 없이 실행)
 * - 권한별 10건(O·R·A·P·U)은 `login-roles.spec.ts` 참고
 */
import { expect, test } from '@playwright/test'

test.describe('로그인 (UI)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('로그인 폼이 렌더링된다', async ({ page }) => {
    await expect(page.getByLabel(/이메일/i)).toBeVisible()
    await expect(page.getByPlaceholder('비밀번호를 입력해 주세요.')).toBeVisible()
    await expect(page.getByRole('button', { name: '로그인', exact: true })).toBeVisible()
  })

  test('잘못된 비밀번호 시 알림(alert)이 뜨고 루트에 남는다', async ({ page }) => {
    await page.getByLabel(/이메일/i).fill('no-such-user@fingate.kr')
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill('definitely-wrong')
    await page.getByRole('button', { name: '로그인', exact: true }).click()

    // useAlert(AlertProvider) + 서버 message — 문구는 게이트웨이 응답에 따라 달라질 수 있음
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toBeVisible({ timeout: 12_000 })
    await expect(dialog).toContainText(
      /로그인|비밀번호|이메일|실패|잘못|오류|invalid|password|credential|사용자|등록|없|불가|denied|fail/i
    )
    await expect(page).toHaveURL('/')
  })
})
