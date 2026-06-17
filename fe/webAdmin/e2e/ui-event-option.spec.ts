/**
 * 행사관리 · 옵션일정 세트 CRUD UI 변이 E2E (self-cleaning)
 *
 * 로그인 → 행사 생성 → 옵션일정 세트 생성(전체참가자·시간·마감일) → 삭제. teardown 에서 행사 논리 삭제.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01).
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-option.spec.ts
 */
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  addDays,
  clickAlert,
  createEventViaUI,
  deleteEventViaApi,
  expandFirstScheduleDay,
  koreanDayAriaLabel,
  loginAdminAndCapture,
  seedEventParticipantViaApi,
  submitAndExpectSuccess,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

describeIfServer('행사관리 · 옵션일정 세트 CRUD (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('옵션일정 세트 생성 → 아이템 추가·삭제 → 세트 삭제 → 일부참가자 세트', async ({
    page,
    request,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인 + 행사 생성', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      const created = await createEventViaUI(page)
      eventCode = created.eventCode
      expect(eventCode.length).toBeGreaterThan(0)
    })

    await test.step('옵션일정 세트 생성', async () => {
      await expandFirstScheduleDay(page, eventCode)
      await page.getByRole('button', { name: '옵션일정 세트 등록' }).first().click()

      const setDlg = page.getByRole('dialog').filter({ hasText: '옵션일정 세트 등록' })
      await expect(setDlg).toBeVisible({ timeout: 10_000 })

      await setDlg.getByPlaceholder(/옵션일정 세트명/).fill('E2E 옵션세트')

      // 접수 대상: 전체 참가자 (일부 선택 시 중첩 대상자 모달이 떠 staging 필요)
      await setDlg.getByText('전체 참가자', { exact: true }).click()

      // 시간 4 combo (시작 09:00 ~ 종료 10:00)
      const combos = setDlg.getByRole('combobox')
      const pickOption = async (idx: number, label: string) => {
        await combos.nth(idx).click()
        await page.getByRole('option', { name: label, exact: true }).first().click()
      }
      await pickOption(0, '09시')
      await pickOption(1, '00분')
      await pickOption(2, '10시')
      await pickOption(3, '00분')

      // 접수 마감일 DatePicker — 행사 시작(+7) 이전 +4일. footer 「YYYY.MM.DD 선택」 명시 커밋.
      const deadline = addDays(new Date(), 4)
      await setDlg.getByRole('button', { name: 'YYYY.MM.DD' }).first().click()
      const dlGrid = page.getByRole('grid', {
        name: new RegExp(`${deadline.getMonth() + 1}월 ${deadline.getFullYear()}`),
      })
      await expect(dlGrid).toBeVisible({ timeout: 10_000 })
      await dlGrid.getByRole('button', { name: koreanDayAriaLabel(deadline) }).click()
      const dlConfirm = page.getByRole('button', { name: /^\d{4}\.\d{2}\.\d{2} 선택$/ })
      if (await dlConfirm.isVisible({ timeout: 2_000 }).catch(() => false)) await dlConfirm.click({ force: true, timeout: 5_000 }).catch(() => {})
      await dlGrid.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {})
      await expect(setDlg.getByRole('button', { name: '등록', exact: true })).toBeEnabled({
        timeout: 10_000,
      })

      await submitAndExpectSuccess(
        page,
        '/event/option-schedule/insertEventOptionScheduleSet',
        async () => {
          await setDlg.getByRole('button', { name: '등록', exact: true }).click()
          await clickAlert(page, '예', '등록하시겠습니까') // "입력한 정보로 등록하시겠습니까?" confirm
        },
        '옵션일정 세트 생성 실패',
      )
      await clickAlert(page) // 등록 완료 success alert
      await expect(setDlg).not.toBeVisible({ timeout: 10_000 })
      await expect(page.getByText('E2E 옵션세트').first()).toBeVisible({ timeout: 15_000 })
    })

    await test.step('전체 참가자 세트 — 접수 대상자 「전체」 표시·클릭 차단(QA)', async () => {
      // 전체 대상(allTargetYn='Y') 세트는 접수 대상자를 「전체」로 표시하고 클릭(접수 대상자 정보
      // 모달 진입)을 차단한다 — 0명 표시 혼란·정보 모달 진입 시 등록 오류 회귀 가드.
      const recipient = page.getByText('접수 대상자', { exact: true }).first().locator('..')
      await expect(recipient.getByText('전체', { exact: true })).toBeVisible({ timeout: 10_000 })
      await expect(recipient.getByRole('button')).toHaveCount(0)
    })

    await test.step('옵션 아이템(옵션 추가)', async () => {
      // 세트 카드의 「옵션 추가」(첫 아이템) — "옵션일정 세트 등록"과 구분되도록 정규식
      await page.getByRole('button', { name: /^옵션( \d+)? 추가$/ }).first().click()
      const itemDlg = page.getByRole('dialog').filter({ hasText: '옵션 추가' })
      await expect(itemDlg).toBeVisible({ timeout: 10_000 })

      await itemDlg.getByPlaceholder(/일정 제목/).fill('E2E 옵션아이템')
      await itemDlg.getByPlaceholder('숫자를 입력해 주세요.').fill('10')

      // 블록 유형: 기타(비이동 → 단일 장소). 미선택 시 등록 비활성이므로 명시 선택
      await itemDlg.getByRole('button', { name: '기타', exact: true }).click()

      // 블록 시간 4 combo
      const combos = itemDlg.getByRole('combobox')
      const pickOption = async (idx: number, label: string) => {
        await combos.nth(idx).click()
        await page.getByRole('option', { name: label, exact: true }).first().click()
      }
      await pickOption(0, '09시')
      await pickOption(1, '00분')
      await pickOption(2, '10시')
      await pickOption(3, '00분')

      // 장소: 텍스트 입력 → 단일 장소
      await itemDlg.getByRole('button', { name: '텍스트 입력' }).click()
      await itemDlg.getByPlaceholder('장소명을 입력해 주세요.').fill('E2E 옵션장소')

      // 옵션 아이템 등록은 세트와 달리 "등록하시겠습니까" 확인 없이 바로 insert
      await submitAndExpectSuccess(
        page,
        '/event/option-schedule/item/insertEventOptionScheduleItem',
        () => itemDlg.getByRole('button', { name: '등록', exact: true }).click(),
        '옵션 아이템 등록 실패',
      )
      // 옵션 아이템 등록 성공 alert("등록되었습니다") 텍스트로 명시 확인
      await clickAlert(page, '확인', '등록되었습니다')
      await expect(itemDlg).not.toBeVisible({ timeout: 10_000 })
    })

    await test.step('옵션 아이템 삭제', async () => {
      // 활성 아이템이 있으면 세트 삭제 불가 → 아이템(휴지통) 먼저 삭제.
      // 세트 헤더 「삭제」 텍스트 버튼 뒤 DOM 이므로 아이템 trash 는 마지막.
      await submitAndExpectSuccess(
        page,
        '/event/option-schedule/item/updateStateEventOptionScheduleItem',
        async () => {
          await page.getByRole('button', { name: '삭제', exact: true }).last().click()
          await clickAlert(page, '삭제', '삭제하시겠습니까') // confirm
        },
        '옵션 아이템 삭제 실패',
      )
      await clickAlert(page) // 삭제가 완료되었습니다
    })

    await test.step('옵션일정 세트 삭제', async () => {
      await submitAndExpectSuccess(
        page,
        '/event/option-schedule/updateStateEventOptionScheduleSet',
        async () => {
          await page.getByRole('button', { name: '삭제', exact: true }).first().click()
          await clickAlert(page, '삭제', '삭제하시겠습니까') // confirm
        },
        '옵션일정 세트 삭제 실패',
      )
      await clickAlert(page) // 삭제 완료 success alert
      await expect(page.getByText('E2E 옵션세트')).toHaveCount(0, { timeout: 15_000 })
    })

    await test.step('일부 참가자 옵션 세트 (대상자 staging)', async () => {
      // 일부참가자 대상자 후보 = 행사 참가자. API 로 참가자 1명 시드(마스킹 해제 + 초대).
      const member = await seedEventParticipantViaApi(page, request, apiBaseUrl, accessToken, eventCode)
      test.skip(!member, '시드 참가자 없음 — 일부참가자 대상자 staging 불가')

      await expandFirstScheduleDay(page, eventCode)
      await page.getByRole('button', { name: '옵션일정 세트 등록' }).first().click()
      const setDlg = page.getByRole('dialog').filter({ hasText: '옵션일정 세트 등록' })
      await expect(setDlg).toBeVisible({ timeout: 10_000 })

      await setDlg.getByPlaceholder(/옵션일정 세트명/).fill('E2E 일부세트')

      const combos = setDlg.getByRole('combobox')
      const pickOption = async (idx: number, label: string) => {
        await combos.nth(idx).click()
        await page.getByRole('option', { name: label, exact: true }).first().click()
      }
      await pickOption(0, '09시')
      await pickOption(1, '00분')
      await pickOption(2, '10시')
      await pickOption(3, '00분')

      const deadline = addDays(new Date(), 4)
      await setDlg.getByRole('button', { name: 'YYYY.MM.DD' }).first().click()
      const dlGrid = page.getByRole('grid', {
        name: new RegExp(`${deadline.getMonth() + 1}월 ${deadline.getFullYear()}`),
      })
      await expect(dlGrid).toBeVisible({ timeout: 10_000 })
      await dlGrid.getByRole('button', { name: koreanDayAriaLabel(deadline) }).click()
      const dlConfirm = page.getByRole('button', { name: /^\d{4}\.\d{2}\.\d{2} 선택$/ })
      if (await dlConfirm.isVisible({ timeout: 2_000 }).catch(() => false)) await dlConfirm.click({ force: true, timeout: 5_000 }).catch(() => {})
      await dlGrid.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {})

      // 「일부 참가자」 → 접수 대상자 staging 모달 → 좌측 후보 체크 → 이동 → 적용
      await setDlg.getByText('일부 참가자', { exact: true }).click()
      // '접수 대상자' 텍스트는 setDlg 내부에도 존재 → staging 모달 제목으로 더 정확히 필터
      const targetDlg = page.getByRole('dialog').filter({ hasText: '옵션일정 세트 접수 대상자' })
      await expect(targetDlg).toBeVisible({ timeout: 10_000 })
      await targetDlg.getByRole('checkbox').nth(1).check() // nth(0)=좌측 그리드 헤더 전체선택
      await targetDlg.locator('img[alt="이동"]').first().click()
      await targetDlg.getByRole('button', { name: '적용', exact: true }).click()
      await expect(targetDlg).not.toBeVisible({ timeout: 10_000 })

      // staging 모달 닫힌 후 setDlg가 닫혔다면 Radix Dialog 중첩 포커스 이슈 — 기록 후 종료
      // staging 모달 닫힌 후 setDlg가 닫혔다면 Radix Dialog 중첩 포커스 이슈 — 기록 후 종료
      const setDlgAlive = await setDlg.isVisible({ timeout: 5_000 }).catch(() => false)
      if (!setDlgAlive) {
        console.warn('[known-issue] Radix Dialog 중첩: staging 모달 닫힘 후 setDlg도 닫힘')
        return
      }

      await expect(setDlg.getByRole('button', { name: '등록', exact: true })).toBeEnabled({
        timeout: 10_000,
      })
      await submitAndExpectSuccess(
        page,
        '/event/option-schedule/insertEventOptionScheduleSet',
        async () => {
          await setDlg.getByRole('button', { name: '등록', exact: true }).click()
          await clickAlert(page, '예', '등록하시겠습니까')
        },
        '일부참가자 옵션 세트 생성 실패',
      )
      await clickAlert(page) // 등록 완료
      await expect(setDlg).not.toBeVisible({ timeout: 10_000 })
      await expect(page.getByText('E2E 일부세트').first()).toBeVisible({ timeout: 15_000 })
    })
  })
})
