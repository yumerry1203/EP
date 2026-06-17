/**
 * 운영관리 · 구성원 초대 UI 변이 E2E (self-cleaning)
 *
 * 로그인 → 운영관리 구성원 관리(조직 그리드) → 조직 상세 → 구성원 초대(신규 사용자) → teardown 초대 철회.
 *
 * 신규 사용자 초대(insertInviteUser)는 이메일·이름·휴대전화를 직접 입력하므로 PII 마스킹 무관(참가자 개별
 * 초대와 달리 자동화 가능). teardown 은 이메일로 초대 구성원을 찾아 updateCancelInvite 로 철회한다.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01).
 * 실행: pnpm -F webAdmin e2e e2e/ui-company.spec.ts
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  cancelInviteByEmail,
  loginAdminAndCapture,
  submitAndExpectSuccess,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('운영관리 · 구성원 초대 (self-cleaning)', () => {
  let accessToken = ''
  let apiBaseUrl = ''
  let clientNo = 0
  const inviteEmail = `e2e_invite_${Date.now()}@example.com`

  test.afterAll(async ({ request }) => {
    await cancelInviteByEmail(request, apiBaseUrl, accessToken, clientNo, inviteEmail)
  })

  test('구성원 초대 (신규 사용자) → 철회', async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      clientNo =
        (await page.evaluate(() => {
          const raw = localStorage.getItem('auth-storage')
          return raw ? (JSON.parse(raw)?.state?.currentClient?.clientNo as number | undefined) : undefined
        })) ?? 0
      expect(clientNo).toBeGreaterThan(0)
    })

    await test.step('조직 상세 → 구성원 초대 팝업', async () => {
      await page.goto('/company/group/list')
      await page.waitForLoadState('domcontentloaded')
      // 조직 그리드 첫 데이터 행 렌더 대기 → 클릭(그룹 상세). nth(0)=헤더
      const firstRow = page.getByRole('row').nth(1)
      await firstRow.waitFor({ state: 'visible', timeout: 15_000 })
      await firstRow.click()
      await page.getByRole('button', { name: '구성원 초대' }).first().click()
      await expect(page.getByRole('dialog').filter({ hasText: '구성원 초대' })).toBeVisible({
        timeout: 10_000,
      })
    })

    await test.step('초대 폼 작성 + 초대', async () => {
      const dlg = page.getByRole('dialog').filter({ hasText: '구성원 초대' })
      await dlg.getByPlaceholder(/이메일/).fill(inviteEmail)
      await dlg.getByPlaceholder('초대할 구성원의 이름을 입력해 주세요.').fill('E2E초대')
      await dlg.getByPlaceholder(/휴대전화/).fill('01012345678')

      // 권한 RadioCard 첫 항목
      await dlg.getByRole('radio').first().check()

      // 조직·직급·직책 SelectBox — 각각 placeholder 클릭 후 첫 옵션 선택.
      // 연속 선택 시 직전 드롭다운 닫힘 race 방지를 위해 옵션 표시 대기 + 선택 후 닫힘 대기.
      const pickFirst = async (placeholder: string) => {
        await dlg.getByText(placeholder, { exact: true }).click()
        const opt = page.getByRole('option').first()
        await opt.waitFor({ state: 'visible', timeout: 5_000 })
        await opt.click()
        await expect(page.getByRole('option').first()).toBeHidden({ timeout: 5_000 })
      }
      await pickFirst('소속 조직을 선택해 주세요.')
      await pickFirst('직급을 선택해 주세요.')
      await pickFirst('직책을 선택해 주세요.')

      await expect(dlg.getByRole('button', { name: '초대', exact: true })).toBeEnabled({
        timeout: 10_000,
      })

      await submitAndExpectSuccess(
        page,
        '/user/manage/insertInviteUser',
        () => dlg.getByRole('button', { name: '초대', exact: true }).click(),
        '구성원 초대 실패',
      )

      // 성공 alert(구성원 초대가 완료되었습니다) 확인
      const alertDlg = page.getByRole('alertdialog')
      await expect(alertDlg).toBeVisible({ timeout: 10_000 })
      await alertDlg.getByRole('button', { name: '확인', exact: true }).click()
    })
  })
})
