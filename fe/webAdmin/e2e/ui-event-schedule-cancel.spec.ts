/**
 * 행사관리 · 공유된 일정 벌크 "일정 취소" UI E2E — 회귀 가드
 *
 * 공유 완료 일정을 체크 → 벌크 "일정 취소" → updateCancelEventSchedule(다건) 취소까지 검증.
 * 행사·일정·참가자 시드·전체참가·공유는 API로 결정적 셋업(UI 날짜 피커 우회), "일정 취소" 버튼만 UI 구동.
 * self-cleaning(afterAll updateStateEvent).
 *
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-schedule-cancel.spec.ts
 */
import type { APIRequestContext } from '@playwright/test'
import { expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  clickAlert,
  deleteEventViaApi,
  expandFirstScheduleDay,
  loginAdminAndCapture,
  seedEventParticipantViaApi,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

const ymd = (offsetDays: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}${m}${day}`
}

describeIfServer('행사관리 · 공유된 일정 벌크 취소 (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  const api = (request: APIRequestContext, ep: string, body: Record<string, unknown>) =>
    request.post(`${apiBaseUrl}${ep}`, {
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      data: body,
    })

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('공유 완료 후 선택 일정을 일정 취소 버튼으로 취소한다', async ({ page, request }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    const eventDate = ymd(8)
    const scheduleCodeSeed = `E2E-CANCEL-${Date.now()}`

    await test.step('로그인 + API 셋업 (행사·일정·전체참가·공유)', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      expect(accessToken.length).toBeGreaterThan(0)

      // 단일일 행사 — 모든 행사일에 일정이 있어야 공유 가능(DATE_WITHOUT_SCHEDULE 방지)
      const evResp = await api(request, '/event/insertEvent', {
        eventTitle: `E2E_CANCEL_${Date.now()}`,
        startDate: eventDate,
        endDate: eventDate,
        eventDeadlineDate: ymd(5),
        eventLocation: 'E2E 취소 검증 장소',
        uniformCollectYn: 'N',
        placeLatitude: 37.5665,
        placeLongitude: 126.978,
        country: '대한민국',
        areaLevel1: '서울특별시',
        staffContactList: [{ contactName: 'E2E담당', contactNumber: '010-0000-0000' }],
      })
      expect(evResp.status()).toBe(200)
      eventCode = (await evResp.json()).data?.eventCode ?? ''
      expect(eventCode.length).toBeGreaterThan(0)

      const schResp = await api(request, '/event/schedule/insertEventSchedule', {
        eventCode,
        eventScheduleCode: scheduleCodeSeed,
        eventDate,
        startDatetime: `${eventDate}0900`,
        endDatetime: `${eventDate}1200`,
        scheduleType: 'MV',
        scheduleName: 'E2E 취소 검증 일정',
        departurePlaceName: 'E2E 출발지',
        departureLatitude: 37.5665,
        departureLongitude: 126.978,
        arrivalPlaceName: 'E2E 도착지',
        arrivalLatitude: 37.4979,
        arrivalLongitude: 127.0276,
      })
      expect(schResp.status()).toBe(200)
      expect((await schResp.json()).success).not.toBe(false)

      // 실제 저장된 일정코드 추출
      const listResp = await api(request, '/event/schedule/getEventScheduleList', {
        eventCode,
        includeCancelledYn: 'N',
      })
      const groups = (await listResp.json()).data as Array<{ scheduleList: Record<string, unknown>[] }>
      const rows = (groups ?? []).flatMap((g) => g.scheduleList ?? [])
      const normal = rows.find((r) => r.scheduleClassification !== 'OPTION')
      const scheduleCode = (normal?.scheduleCode ?? normal?.eventScheduleCode) as string
      expect(scheduleCode?.length ?? 0).toBeGreaterThan(0)

      // 행사에 실제 참가자 1명 시드(마스킹 해제→구성원 초대→P 승격) — shareCheck PARTICIPANT_NOT_REGISTERED 해소 전제
      const seeded = await seedEventParticipantViaApi(page, request, apiBaseUrl, accessToken, eventCode)
      if (!seeded) {
        test.skip(true, '참가자 시드 실패(가용 구성원 없음 또는 마스킹 rate limit) — 환경 제약')
      }

      // 전체참가(allParticipantYn=Y) → 공유 사전조건 충족
      const partResp = await api(request, '/event/schedule/participant/updateEventScheduleParticipant', {
        eventCode,
        eventScheduleCodeList: [scheduleCode],
        participantScope: 'ALL',
      })
      expect(partResp.status()).toBe(200)
      expect((await partResp.json()).data?.updatedScheduleCount ?? 0).toBeGreaterThanOrEqual(1)

      const checkResp = await api(request, '/event/schedule/getEventScheduleShareCheck', { eventCode })
      const checkData = (await checkResp.json()).data as {
        shareableYn?: string
        blockingItemList?: { blockingType?: string }[]
      }
      expect(checkData.shareableYn, `shareCheck blocked: ${JSON.stringify(checkData.blockingItemList)}`).toBe('Y')

      const shareResp = await api(request, '/event/schedule/updateEventScheduleShare', { eventCode })
      expect(shareResp.status()).toBe(200)
      expect((await shareResp.json()).data?.scheduleShareYn).toBe('Y')
    })

    await test.step('일정관리 진입 — 공유 완료 상태 확인', async () => {
      await expandFirstScheduleDay(page, eventCode)
      await expect(page.getByText('일정 공유 완료', { exact: true })).toBeVisible({ timeout: 20_000 })
    })

    await test.step('일정 취소 버튼 → confirm → updateCancelEventSchedule 200', async () => {
      const selectAll = page.locator('[id^="select-all-"]').first()
      await expect(selectAll).toBeVisible({ timeout: 15_000 })
      await selectAll.click()

      const cancelBtn = page.getByRole('button', { name: '일정 취소', exact: true })
      await expect(cancelBtn).toBeEnabled({ timeout: 10_000 })
      await cancelBtn.click()

      const confirmDlg = page
        .getByRole('alertdialog')
        .filter({ hasText: '선택한 일정을 취소하시겠습니까' })
      await expect(confirmDlg).toBeVisible({ timeout: 10_000 })
      await page.screenshot({ path: 'e2e/test-results/cancel-confirm.png' })

      const cancelPromise = page.waitForResponse(
        (r) =>
          r.url().includes('/event/schedule/updateCancelEventSchedule') &&
          r.request().method() === 'POST',
        { timeout: 30_000 },
      )
      await confirmDlg.getByRole('button', { name: '일정 취소', exact: true }).click()
      const cancelResp = await cancelPromise
      expect(cancelResp.status()).toBe(200)
      const body = (await cancelResp.json()) as {
        success?: boolean
        data?: { cancelledScheduleCount?: number }
      }
      expect(body.success).toBe(true)
      expect(body.data?.cancelledScheduleCount ?? 0).toBeGreaterThanOrEqual(1)
      await clickAlert(page, '확인', /취소가 완료/)
    })

    await test.step('취소일정 함께 보기 → 취소 badge 노출 확인', async () => {
      const switchEl = page.locator('#show-canceled-switch')
      await expect(switchEl).toBeVisible({ timeout: 10_000 })
      await switchEl.click()
      await expect(page.getByText('취소', { exact: true }).first()).toBeVisible({ timeout: 10_000 })
      await page.screenshot({ path: 'e2e/test-results/cancel-done.png' })
    })
  })
})
