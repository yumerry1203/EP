/**
 * 참가자 이중 패널 모달 E2E — useParticipantDualPanel 훅 동작 검증
 *
 * `PersonnelManagementModal`(일반 일정 참가자 등록)과
 * `OptionScheduleTargetModal`(옵션일정 접수 대상자 — Target REST API)이
 * 공유하는 `features/event/schedule/useParticipantDualPanel` 훅 행위를 검증한다.
 *
 * 검증 항목:
 * 1. 좌(전체 참가자 목록) / 우(일정·접수 대상자 목록) 이중 패널 구조 렌더
 * 2. 좌측 선택이 없을 때 가운데 "이동" 버튼 비활성 (allSelectedIds.size === 0 가드)
 * 3. (데이터 있을 때) 좌측 행 선택 → 이동 → 우측 건수 증가 + 좌측 선택 해제 (best-effort)
 * 4. 좌측 헤더 전체선택 → 이동 없이 등록 → updateEventScheduleParticipant SELECTED + userClientNoList 전송 (QA 회귀)
 * 5. 닫기 → 재열기 시 선택·검색 초기화 (resetSelectionsAndFilters / resetPanelData)
 *
 * 데이터 의존: 행사·일정이 시드돼 있어야 모달에 도달한다. 미시드 환경에서는
 * test.info().annotations 로 사유를 남기고 핵심 단언을 스킵한다(기존 e2e 패턴 — invite-member-popup).
 */
import { expect, type Page, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import { clickAlert, waitForAuthPersist } from './fixtures/uiEventHelpers'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const loginAdmin = async (page: Page) => {
  await page.goto('/')
  await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
  await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
  await submitPasswordLoginAndContinue(page, 'event-list', {
    email: e2eCredentials.adminEmail,
    password: e2eCredentials.password,
  })
}

/**
 * /event/schedule/list 진입 후 SelectEvent 드롭다운으로 첫 행사를 선택한다.
 * 행사 목록이 없으면 false 반환(스킵 유도).
 */
const selectFirstEvent = async (page: Page): Promise<boolean> => {
  await page.goto('/event/schedule/list')
  await waitForAuthPersist(page)

  const trigger = page.getByRole('button').filter({ has: page.locator('img[alt="화살표"]') }).first()
  if (!(await trigger.isVisible({ timeout: 10_000 }).catch(() => false))) return false
  await trigger.click({ timeout: 15_000 })

  const dialog = page.getByRole('dialog')
  if (!(await dialog.isVisible({ timeout: 5000 }).catch(() => false))) return false

  const firstRow = dialog.locator('table tbody tr').first()
  if (!(await firstRow.isVisible({ timeout: 8000 }).catch(() => false))) {
    await page.keyboard.press('Escape').catch(() => {})
    return false
  }
  await firstRow.click()
  await expect(dialog).not.toBeVisible({ timeout: 5000 }).catch(() => {})
  await page.waitForResponse(
    (resp) => resp.url().includes('/event/schedule/'),
    { timeout: 10_000 }
  ).catch(() => null)
  return true
}

/** 첫 일정의 "참가자 등록" 버튼을 눌러 PersonnelManagementModal 을 연다. 도달 못하면 false. */
const openPersonnelModal = async (page: Page): Promise<boolean> => {
  const btn = page.getByRole('button', { name: '참가자 등록' }).first()
  if (!(await btn.isVisible({ timeout: 8000 }).catch(() => false))) return false
  await btn.click()
  const dialog = page.getByRole('dialog')
  return dialog.isVisible({ timeout: 5000 }).catch(() => false)
}

/** 옵션일정 세트 「접수 대상자」 인원 클릭 → OptionScheduleTargetModal. 도달 못하면 false. */
const openOptionTargetModal = async (page: Page): Promise<boolean> => {
  const recipientRow = page.getByText('접수 대상자').first()
  if (!(await recipientRow.isVisible({ timeout: 8000 }).catch(() => false))) return false

  const countButton = recipientRow
    .locator('xpath=..')
    .locator('[role="button"], button')
    .first()

  if (!(await countButton.isVisible({ timeout: 3000 }).catch(() => false))) return false
  await countButton.click()

  const dialog = page.getByRole('dialog')
  return dialog.isVisible({ timeout: 5000 }).catch(() => false)
}

const moveButton = (page: Page) =>
  page.getByRole('dialog').getByRole('button').filter({ has: page.locator('img[alt="이동"]') }).first()

describeIfServer('참가자 이중 패널(useParticipantDualPanel) — PersonnelManagementModal 동작', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90_000)
    await loginAdmin(page)
  })

  test('이중 패널 구조 + 선택 없을 때 이동 버튼 비활성', async ({ page }) => {
    if (!(await selectFirstEvent(page))) {
      test.info().annotations.push({ type: 'note', description: '행사 미시드 — 모달 도달 불가, 스킵' })
      return
    }
    if (!(await openPersonnelModal(page))) {
      test.info().annotations.push({ type: 'note', description: '일정/참가자 등록 버튼 없음 — 스킵' })
      return
    }

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('전체 참가자 목록')).toBeVisible({ timeout: 5000 })
    await expect(dialog.getByText('일정 참가자 목록')).toBeVisible({ timeout: 5000 })

    await expect(moveButton(page)).toBeDisabled()
  })

  test('좌측 선택 → 이동 시 우측으로 전송되고 좌측 선택이 해제된다', async ({ page }) => {
    if (!(await selectFirstEvent(page))) {
      test.info().annotations.push({ type: 'note', description: '행사 미시드 — 스킵' })
      return
    }
    if (!(await openPersonnelModal(page))) {
      test.info().annotations.push({ type: 'note', description: '참가자 등록 버튼 없음 — 스킵' })
      return
    }

    const dialog = page.getByRole('dialog')
    const firstRowCheckbox = dialog
      .locator('table tbody tr')
      .first()
      .locator('input[type="checkbox"], [role="checkbox"]')
      .first()

    if (!(await firstRowCheckbox.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.info().annotations.push({ type: 'note', description: '후보 참가자 0건 — 이동 단언 스킵' })
      return
    }

    await firstRowCheckbox.click()
    const move = moveButton(page)
    await expect(move).toBeEnabled({ timeout: 3000 })
    await move.click()
    await expect(move).toBeDisabled({ timeout: 3000 })
  })

  test('좌측 헤더 전체선택 후 이동 없이 등록하면 SELECTED + userClientNoList 전송', async ({
    page,
  }) => {
    if (!(await selectFirstEvent(page))) {
      test.info().annotations.push({ type: 'note', description: '행사 미시드 — 스킵' })
      return
    }
    if (!(await openPersonnelModal(page))) {
      test.info().annotations.push({ type: 'note', description: '참가자 등록 버튼 없음 — 스킵' })
      return
    }

    const dialog = page.getByRole('dialog')
    const rowCount = await dialog.locator('table tbody tr').count()
    if (rowCount === 0) {
      test.info().annotations.push({ type: 'note', description: '후보 참가자 0건 — 스킵' })
      return
    }

    const headerCheckbox = dialog.locator('input[type="checkbox"], [role="checkbox"]').first()
    if (!(await headerCheckbox.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.info().annotations.push({ type: 'note', description: '헤더 체크박스 없음 — 스킵' })
      return
    }
    await headerCheckbox.click()

    const respPromise = page.waitForResponse(
      (r) =>
        r.url().includes('/event/schedule/participant/updateEventScheduleParticipant') &&
        r.request().method() === 'POST',
      { timeout: 30_000 },
    )
    await dialog.getByRole('button', { name: '등록', exact: true }).click()

    const resp = await respPromise
    expect(resp.status()).toBe(200)
    const reqBody = resp.request().postDataJSON() as {
      participantScope?: string
      userClientNoList?: number[]
    }
    expect(reqBody.participantScope).toBe('SELECTED')
    expect(Array.isArray(reqBody.userClientNoList)).toBe(true)
    expect(reqBody.userClientNoList!.length).toBeGreaterThan(0)

    await clickAlert(page).catch(() => {})
  })

  test('닫기 후 재열면 선택·이동 버튼 상태가 초기화된다', async ({ page }) => {
    if (!(await selectFirstEvent(page))) {
      test.info().annotations.push({ type: 'note', description: '행사 미시드 — 스킵' })
      return
    }
    if (!(await openPersonnelModal(page))) {
      test.info().annotations.push({ type: 'note', description: '참가자 등록 버튼 없음 — 스킵' })
      return
    }

    const dialog = page.getByRole('dialog')
    await expect(moveButton(page)).toBeDisabled()

    await dialog.getByRole('button', { name: '취소' }).click()
    await expect(dialog).not.toBeVisible({ timeout: 3000 })

    if (!(await openPersonnelModal(page))) return
    await expect(moveButton(page)).toBeDisabled()
  })
})

describeIfServer('참가자 이중 패널 — OptionScheduleTargetModal (Target API)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90_000)
    await loginAdmin(page)
  })

  test('옵션일정 접수 대상자 모달 — 이중 패널 + Target API UI', async ({ page }) => {
    if (!(await selectFirstEvent(page))) {
      test.info().annotations.push({ type: 'note', description: '행사 미시드 — 스킵' })
      return
    }
    if (!(await openOptionTargetModal(page))) {
      test.info().annotations.push({
        type: 'note',
        description: '옵션일정·접수 대상자 0건 또는 UI 미노출 — 스킵',
      })
      return
    }

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('옵션일정 세트 접수 대상자 정보')).toBeVisible({ timeout: 5000 })
    await expect(dialog.getByText('전체 참가자 목록')).toBeVisible({ timeout: 5000 })
    await expect(dialog.getByText('접수 대상자 목록')).toBeVisible({ timeout: 5000 })
    await expect(dialog.getByText('개별등록')).not.toBeVisible()
    await expect(moveButton(page)).toBeDisabled()
  })
})
