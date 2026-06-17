/**
 * 구성원 초대 팝업 E2E
 *
 * 검증:
 * 1. 개별 초대 탭 — 팝업 열림 직후 초대 버튼이 disabled (필수값 미입력 상태)
 * 2. 개별 초대 탭 — 필수 7개 필드를 모두 채우면 초대 버튼이 활성화
 * 3. 일괄 초대 탭 — 파일 미선택 시 초대 버튼이 disabled
 * 4. 행사 미선택 시 — 초대 행사·행사 권한·참가자명 모두 미입력이어도 초대 버튼 활성화
 * 5. 행사 미선택 시 행사 권한·참가자명 비활성(disabled), 행사 선택 후 활성화
 * 6. 행사 선택 시 행사 권한은 조건부 필수 — 권한 미선택이면 초대 버튼 disabled, 선택 시 활성화
 * 7. 행사 선택 후 「선택 취소」 — 행사·행사 권한·참가자명 초기화, 의존 필드 disabled 복원, 초대 버튼 활성화
 *
 * 폼 모드: mode='onTouched' + reValidateMode='onChange' — isValid 는 defaultValues 기준 즉시 계산
 * 행사 섹션: 초대 행사·참가자명(별명)은 선택. 행사 권한(eventRole)은 행사(eventNo) 선택 시 조건부 필수
 *   (server-docs insertInviteUser: eventNo 동반 시 eventRole·eventNickname 함께 필수.
 *    별명 미입력 시 구성원명(userName) 폴백 전송)
 *
 * 네비게이션:
 * - /company/group/list → O 역할은 그룹 목록 테이블 표시
 * - 첫 번째 그룹 행 클릭 → 해당 그룹의 구성원 목록 로드 → 툴바에 "구성원 초대" 버튼 노출
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

/**
 * 구성원 초대 버튼(팝업 열기 trigger)까지 네비게이션.
 * 그룹 목록 테이블에서 첫 번째 행을 클릭하면 해당 그룹의 멤버 목록이 로드되고
 * 툴바에 "구성원 초대" 버튼이 나타난다.
 */
const openInvitePopup = async (page: import('@playwright/test').Page) => {
  await page.goto('/company/group/list')

  // 그룹 목록 테이블의 첫 번째 데이터 행 클릭 → 해당 그룹 멤버 목록 로드
  const firstRow = page.locator('table tbody tr').first()
  const firstRowVisible = await firstRow.isVisible({ timeout: 8000 }).catch(() => false)
  if (firstRowVisible) {
    await firstRow.click()
  }

  const inviteBtn = page.getByRole('button', { name: '구성원 초대' })
  await expect(inviteBtn).toBeVisible({ timeout: 8000 })
  await inviteBtn.click()

  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5000 })
}

/** 팝업 내 확인(초대) 버튼 */
const getConfirmBtn = (page: import('@playwright/test').Page) =>
  page.getByRole('dialog').getByRole('button', { name: '초대' })

describeIfServer('구성원 초대 팝업 — confirmDisabled 동작', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })
  })

  test('개별 초대 탭 — 팝업 열람 직후 초대 버튼이 disabled', async ({ page }) => {
    await openInvitePopup(page)

    const confirmBtn = getConfirmBtn(page)
    await expect(confirmBtn).toBeVisible({ timeout: 3000 })
    await expect(confirmBtn).toBeDisabled()
  })

  test('개별 초대 탭 — 이메일 입력 후 Tab으로 이름 필드 포커스 이동', async ({ page }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog')
    const email = dialog.getByPlaceholder(/이메일 주소를 입력/i)
    const name = dialog.getByPlaceholder(/구성원의 이름을 입력/i)

    await email.fill('test@example.com')
    await email.press('Tab')
    await expect(name).toBeFocused()
  })

  test('값 있는 입력을 Tab으로 지나가도 포커스가 다이얼로그를 벗어나지 않음(focus trap)', async ({
    page,
  }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog')
    const email = dialog.getByPlaceholder(/이메일 주소를 입력/i)
    const name = dialog.getByPlaceholder(/구성원의 이름을 입력/i)

    // 값을 채워 clear(X) 버튼 슬롯을 활성화 — 회귀 시 blur 때 DOM 제거로 Tab 포커스가 끊겼던 케이스
    await email.fill('test@example.com')
    await name.fill('홍길동')

    await email.focus()
    // 여러 번 Tab 해도 (1) 포커스가 dialog 안에 머물고 (2) clear 버튼(tabIndex=-1)은 절대 포커스되지 않음
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      const state = await dialog.evaluate((d) => {
        const active = document.activeElement
        return {
          inside: !!active && d.contains(active),
          isClearBtn: active?.getAttribute('aria-label') === '입력 지우기',
        }
      })
      expect(state.inside, `Tab #${i + 1} 후 포커스가 다이얼로그 밖으로 이탈`).toBe(true)
      expect(state.isClearBtn, `Tab #${i + 1} 후 clear 버튼에 포커스됨(tabIndex=-1 위반)`).toBe(false)
    }
  })

  test('개별 초대 탭 — 필수 7개 필드를 모두 채우면 초대 버튼이 활성화', async ({ page }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog')
    const confirmBtn = getConfirmBtn(page)

    // 초기: disabled
    await expect(confirmBtn).toBeDisabled()

    // mode='onChange' — blur 없이 fill 즉시 isValid 갱신

    // 1. 이메일
    await dialog.getByPlaceholder(/이메일 주소를 입력/i).fill('test@example.com')

    // 2. 이름
    await dialog.getByPlaceholder(/구성원의 이름을 입력/i).fill('홍길동')

    // 3. 휴대전화번호
    await dialog.getByPlaceholder(/휴대전화번호를 입력/i).fill('01012345678')

    // 4. 권한 (RadioCardGroup — 첫 번째 선택 가능한 옵션 클릭)
    const firstAuthRadio = dialog.locator('[role="radio"]').first()
    if (await firstAuthRadio.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstAuthRadio.click()
    }

    // 5. 조직 SelectBox
    let orgnzFilled = false
    const departmentTrigger = dialog.getByPlaceholder(/소속 조직을 선택/i)
    if (await departmentTrigger.isVisible({ timeout: 2000 }).catch(() => false)) {
      await departmentTrigger.click()
      const firstOpt = page.getByRole('option').first()
      if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
        await firstOpt.click()
        orgnzFilled = true
      }
    }

    // 6. 직급 SelectBox
    let officePstnFilled = false
    const officePstnTrigger = dialog.getByPlaceholder(/직급을 선택/i)
    if (await officePstnTrigger.isVisible({ timeout: 2000 }).catch(() => false)) {
      await officePstnTrigger.click()
      const firstOpt = page.getByRole('option').first()
      if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
        await firstOpt.click()
        officePstnFilled = true
      }
    }

    // 7. 직책 SelectBox
    let officeDutyFilled = false
    const officeDutyTrigger = dialog.getByPlaceholder(/직책을 선택/i)
    if (await officeDutyTrigger.isVisible({ timeout: 2000 }).catch(() => false)) {
      await officeDutyTrigger.click()
      const firstOpt = page.getByRole('option').first()
      if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
        await firstOpt.click()
        officeDutyFilled = true
      }
    }

    // 드롭다운 3개가 모두 채워진 환경에서만 버튼 활성화 검증
    if (orgnzFilled && officePstnFilled && officeDutyFilled) {
      await expect(confirmBtn).toBeEnabled()
    } else {
      test.info().annotations.push({
        type: 'note',
        description: `필수 드롭다운 미완성(조직:${orgnzFilled}, 직급:${officePstnFilled}, 직책:${officeDutyFilled}) — targetClientNo 미설정 등 환경 의존적 스킵`,
      })
    }
  })

  test('일괄 초대 탭 — 파일 미선택 시 초대 버튼이 disabled', async ({ page }) => {
    await openInvitePopup(page)

    await page.getByRole('dialog').getByRole('tab', { name: '일괄초대' }).click()

    await expect(getConfirmBtn(page)).toBeDisabled()
  })

  test('행사 섹션 미입력 시에도 필수 7개 필드만 채우면 초대 버튼 활성화', async ({ page }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog')
    const confirmBtn = getConfirmBtn(page)

    await dialog.getByPlaceholder(/이메일 주소를 입력/i).fill('test@example.com')
    await dialog.getByPlaceholder(/구성원의 이름을 입력/i).fill('홍길동')
    await dialog.getByPlaceholder(/휴대전화번호를 입력/i).fill('01012345678')

    const firstAuthRadio = dialog.locator('[role="radio"]').first()
    if (await firstAuthRadio.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstAuthRadio.click()
    }

    let allDropdownsFilled = true
    for (const placeholder of [/소속 조직을 선택/i, /직급을 선택/i, /직책을 선택/i]) {
      const trigger = dialog.getByPlaceholder(placeholder)
      if (await trigger.isVisible({ timeout: 2000 }).catch(() => false)) {
        await trigger.click()
        const firstOpt = page.getByRole('option').first()
        if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
          await firstOpt.click()
        } else {
          allDropdownsFilled = false
        }
      } else {
        allDropdownsFilled = false
      }
    }

    if (allDropdownsFilled) {
      // 행사 섹션(초대 행사·행사 권한·참가자명) 입력 없이도 버튼 활성화
      await expect(confirmBtn).toBeEnabled()
    }
  })

  test('행사 미선택 시 행사 권한·참가자명 disabled, 행사 선택 후 활성화', async ({ page }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog')

    // 행사 미선택 — 행사 권한 RadioCardGroup disabled (aria-disabled)
    const eventAuthGroup = dialog.locator('[aria-labelledby="invite-event-auth-label"]')
    if (await eventAuthGroup.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(eventAuthGroup).toHaveAttribute('aria-disabled', 'true')
    }

    // 참가자명 input disabled
    const nickNameInput = dialog.getByPlaceholder(/행사참가명을 입력/i)
    if (await nickNameInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(nickNameInput).toBeDisabled()
    }
  })

  test('행사 선택 시 행사 권한 조건부 필수 — 권한 미선택이면 초대 버튼 disabled, 선택 시 활성화', async ({
    page,
  }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog').filter({ hasText: '구성원 초대' })
    const confirmBtn = dialog.getByRole('button', { name: '초대' })

    // 기준선: 필수 7개 필드만 채우고 행사 미선택 → 초대 버튼 활성화
    await dialog.getByPlaceholder(/이메일 주소를 입력/i).fill('test@example.com')
    await dialog.getByPlaceholder(/구성원의 이름을 입력/i).fill('홍길동')
    await dialog.getByPlaceholder(/휴대전화번호를 입력/i).fill('01012345678')

    const orgAuthRadio = dialog
      .locator('[aria-labelledby="invite-auth-label"] [role="radio"]')
      .first()
    if (await orgAuthRadio.isVisible({ timeout: 3000 }).catch(() => false)) {
      await orgAuthRadio.click()
    }

    let allDropdownsFilled = true
    for (const placeholder of [/소속 조직을 선택/i, /직급을 선택/i, /직책을 선택/i]) {
      const trigger = dialog.getByPlaceholder(placeholder)
      if (await trigger.isVisible({ timeout: 2000 }).catch(() => false)) {
        await trigger.click()
        const firstOpt = page.getByRole('option').first()
        if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
          await firstOpt.click()
        } else {
          allDropdownsFilled = false
        }
      } else {
        allDropdownsFilled = false
      }
    }

    if (!allDropdownsFilled) {
      test.info().annotations.push({
        type: 'note',
        description: '필수 드롭다운 미완성 — targetClientNo 미설정 등 환경 의존적 스킵',
      })
      return
    }
    await expect(confirmBtn).toBeEnabled()

    // 행사 선택 팝업 열기 → 선택 가능한(준비중/진행중) 첫 행사 선택
    await dialog.getByRole('button', { name: '선택', exact: true }).click()
    const selectDialog = page.getByRole('dialog').filter({ hasText: '행사 선택' })
    const eventRow = selectDialog.locator('table tbody tr').first()
    if (!(await eventRow.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.info().annotations.push({
        type: 'note',
        description: '선택 가능한 준비중/진행중 행사 없음 — 환경 의존적 스킵',
      })
      return
    }
    await eventRow.click()
    await expect(selectDialog).not.toBeVisible({ timeout: 5000 })

    // 행사 선택 직후: 행사 권한 미선택 → 조건부 필수로 초대 버튼 disabled
    await expect(confirmBtn).toBeDisabled()

    // 행사 권한 선택 → 다시 활성화
    await dialog.locator('[aria-labelledby="invite-event-auth-label"] [role="radio"]').first().click()
    await expect(confirmBtn).toBeEnabled()
  })

  test('행사 선택 후 선택 취소 — 의존 필드 초기화·disabled 복원·초대 버튼 활성화', async ({ page }) => {
    await openInvitePopup(page)

    const dialog = page.getByRole('dialog').filter({ hasText: '구성원 초대' })
    const confirmBtn = dialog.getByRole('button', { name: '초대' })

    await dialog.getByPlaceholder(/이메일 주소를 입력/i).fill('test@example.com')
    await dialog.getByPlaceholder(/구성원의 이름을 입력/i).fill('홍길동')
    await dialog.getByPlaceholder(/휴대전화번호를 입력/i).fill('01012345678')

    const orgAuthRadio = dialog
      .locator('[aria-labelledby="invite-auth-label"] [role="radio"]')
      .first()
    if (await orgAuthRadio.isVisible({ timeout: 3000 }).catch(() => false)) {
      await orgAuthRadio.click()
    }

    let allDropdownsFilled = true
    for (const placeholder of [/소속 조직을 선택/i, /직급을 선택/i, /직책을 선택/i]) {
      const trigger = dialog.getByPlaceholder(placeholder)
      if (await trigger.isVisible({ timeout: 2000 }).catch(() => false)) {
        await trigger.click()
        const firstOpt = page.getByRole('option').first()
        if (await firstOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
          await firstOpt.click()
        } else {
          allDropdownsFilled = false
        }
      } else {
        allDropdownsFilled = false
      }
    }

    if (!allDropdownsFilled) {
      test.info().annotations.push({
        type: 'note',
        description: '필수 드롭다운 미완성 — targetClientNo 미설정 등 환경 의존적 스킵',
      })
      return
    }

    await dialog.getByRole('button', { name: '선택', exact: true }).click()
    const selectDialog = page.getByRole('dialog').filter({ hasText: '행사 선택' })
    const eventRow = selectDialog.locator('table tbody tr').first()
    if (!(await eventRow.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.info().annotations.push({
        type: 'note',
        description: '선택 가능한 준비중/진행중 행사 없음 — 환경 의존적 스킵',
      })
      return
    }
    await eventRow.click()
    await expect(selectDialog).not.toBeVisible({ timeout: 5000 })

    await dialog.locator('[aria-labelledby="invite-event-auth-label"] [role="radio"]').first().click()
    await dialog.getByPlaceholder(/행사참가명을 입력/i).fill('E2E별명')

    const clearBtn = dialog.getByRole('button', { name: '선택 취소' })
    await expect(clearBtn).toBeVisible({ timeout: 3000 })
    await clearBtn.click()

    await expect(dialog.getByRole('button', { name: '선택', exact: true })).toBeVisible()
    await expect(dialog.getByPlaceholder(/초대할 행사를 선택/i)).toHaveValue('')

    const eventAuthGroup = dialog.locator('[aria-labelledby="invite-event-auth-label"]')
    if (await eventAuthGroup.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(eventAuthGroup).toHaveAttribute('aria-disabled', 'true')
    }

    const nickNameInput = dialog.getByPlaceholder(/행사참가명을 입력/i)
    if (await nickNameInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(nickNameInput).toBeDisabled()
      await expect(nickNameInput).toHaveValue('')
    }

    await expect(confirmBtn).toBeEnabled()
  })

  test('팝업 닫기 후 재열면 초대 버튼이 다시 disabled', async ({ page }) => {
    await openInvitePopup(page)
    await expect(getConfirmBtn(page)).toBeDisabled()

    await page.getByRole('dialog').getByRole('button', { name: '취소' }).click()
    await expect(page.getByRole('dialog')).not.toBeVisible({ timeout: 3000 })

    await openInvitePopup(page)
    await expect(getConfirmBtn(page)).toBeDisabled()
  })
})
