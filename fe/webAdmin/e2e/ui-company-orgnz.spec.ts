/**
 * 운영관리 · 조직명 수정 취소 확인 다이얼로그 UI 변이 E2E (no-mutation)
 *
 * 로그인 → 조직 관리 → (OWNER면 회사 선택) → 조직 선택 → 우측 「수정」 → 조직명 변경 →
 * 「취소」 → 확인 alert("수정하신 내용이 저장되지 않습니다…") → 「아니요」.
 *
 * 회귀 방지 대상: 「아니요」 클릭 후 확인 alert 이 한 번 더 뜨던 중복 confirm 버그.
 *  - Popup.dismiss 계약 위반(onCancel 이 false 미반환) + onOpenChange 가 handleEditClose 재호출.
 *  - 이름을 저장하지 않으므로(취소만) 서버 변이·teardown 불필요.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01) + 해당 회사에 조직 1건 이상.
 * 실행: pnpm -F webAdmin e2e e2e/ui-company-orgnz.spec.ts
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { loginAdminAndCapture } from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('운영관리 · 조직명 수정 취소 확인', () => {
  test('취소 → 아니요: 확인 alert 은 1회만 뜨고 수정 모달은 유지된다', async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인', async () => {
      // loginAdminAndCapture 가 persist(auth-storage) 완료까지 대기하므로 후속 goto 안전
      await loginAdminAndCapture(page)
    })

    await test.step('조직 관리 진입 (OWNER면 회사 선택)', async () => {
      await page.goto('/company/orgnz/list')
      await page.waitForLoadState('domcontentloaded')

      // OWNER 는 clientNo 없으면 회사 목록 먼저 표시 → 첫 회사 선택.
      // manage view 마커("조직 일괄 업로드" 버튼) 또는 회사 그리드 첫 행 중 먼저 뜨는 것 대기.
      const uploadBtn = page.getByRole('button', { name: '조직 일괄 업로드' })
      const firstCompanyRow = page.getByRole('row').nth(1)
      await expect(uploadBtn.or(firstCompanyRow)).toBeVisible({ timeout: 20_000 })
      if (!(await uploadBtn.isVisible())) {
        await firstCompanyRow.click()
        await expect(uploadBtn).toBeVisible({ timeout: 20_000 })
      }
    })

    await test.step('조직 선택 → 수정 모달 열기', async () => {
      const tree = page.getByRole('tree')
      await expect(tree).toBeVisible({ timeout: 20_000 })
      // 첫 조직 노드(button) 또는 리프(div.cursor-pointer) 선택
      const firstOrg = tree.locator('button, [class*="cursor-pointer"]').first()
      await firstOrg.waitFor({ state: 'visible', timeout: 15_000 })
      await firstOrg.click()

      // 선택 → 상세 로드 → 우측 「수정」(aria-label="조직명 수정") 노출
      const editBtn = page.getByRole('button', { name: '조직명 수정' })
      await expect(editBtn).toBeVisible({ timeout: 15_000 })
      await editBtn.click()
    })

    const editDialog = page.getByRole('dialog').filter({ hasText: '조직명 수정' })
    const discardConfirm = page
      .getByRole('alertdialog')
      .filter({ hasText: '수정하신 내용이 저장되지 않습니다' })

    await test.step('조직명 변경 후 취소 → 확인 alert', async () => {
      await expect(editDialog).toBeVisible({ timeout: 10_000 })
      const nameInput = editDialog.getByPlaceholder('조직명을 입력하세요')
      await nameInput.fill(`E2E변경_${Date.now() % 100000}`)

      await editDialog.getByRole('button', { name: '취소' }).click()
      await expect(discardConfirm).toBeVisible({ timeout: 10_000 })
    })

    await test.step('아니요 → 확인 alert 은 재출현하지 않고 수정 모달 유지 (회귀 검증)', async () => {
      await discardConfirm.getByRole('button', { name: '아니요', exact: true }).click()

      // 닫힌 뒤 재출현(중복 confirm 버그)하지 않는지 — 정착 시간 후 DOM 부재 확인
      await expect(discardConfirm).toHaveCount(0, { timeout: 5_000 })
      await page.waitForTimeout(700)
      await expect(
        discardConfirm,
        '아니요 클릭 후 확인 alert 이 다시 표시됨(중복 confirm 회귀)',
      ).toHaveCount(0)

      // 수정 모달은 열린 채 유지
      await expect(editDialog).toBeVisible()
    })

    await test.step('정리: 취소 → 예 로 모달 닫기 (예 경로도 재confirm 없음 확인)', async () => {
      await editDialog.getByRole('button', { name: '취소' }).click()
      await expect(discardConfirm).toBeVisible({ timeout: 10_000 })
      await discardConfirm.getByRole('button', { name: '예', exact: true }).click()
      await expect(editDialog).toBeHidden({ timeout: 10_000 })
    })
  })
})
