/**
 * 교통수단 등록 모달 — 비행기(AIR) 폼 UI E2E (self-cleaning)
 *
 * Figma WEB_EM_060101_POP_2/2:
 * - 항공사 한글 입력 · 항공편 3~8자 · 탑승 마감시간
 * - BUS/AIR 각각 "기존 정보 불러오기" 버튼 노출 (탑승 마감시간 아래)
 *
 * 행사·이동(MV) 일정을 API 로 자가 시드해 기존 데이터에 의존하지 않는다(결정적).
 * 실행: E2E_PASSWORD=... pnpm exec playwright test e2e/transport-form.spec.ts
 */
import { expect, test } from '@playwright/test'

import { hasE2ePassword } from './fixtures/e2eCredentials'
import { addDays, deleteEventViaApi, loginAdminAndCapture } from './fixtures/uiEventHelpers'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

type ApiContext = { accessToken: string; apiBaseUrl: string }

const apiPost = async (
  request: import('@playwright/test').APIRequestContext,
  ctx: ApiContext,
  endpoint: string,
  body: Record<string, unknown> = {}
) => {
  return request.post(`${ctx.apiBaseUrl}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ctx.accessToken}`,
    },
    data: body,
  })
}

const ymd = (offset: number): string => {
  const d = addDays(new Date(), offset)
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

/** 행사 + 이동(MV) 일정 1건 API 시드 — 교통 일정 목록의 행을 결정적으로 보장 */
const seedEventWithMoveSchedule = async (
  request: import('@playwright/test').APIRequestContext,
  ctx: ApiContext
): Promise<{ eventCode: string; eventDate: string }> => {
  const eventDate = ymd(7)
  const evResp = await apiPost(request, ctx, '/event/insertEvent', {
    eventTitle: `E2E_TRANSPORT_${Date.now()}`,
    startDate: eventDate,
    endDate: eventDate,
    eventDeadlineDate: ymd(5),
    eventLocation: 'E2E 교통폼 검증 장소',
    uniformCollectYn: 'N',
    placeLatitude: 37.5665,
    placeLongitude: 126.978,
    country: '대한민국',
    areaLevel1: '서울특별시',
    staffContactList: [{ contactName: 'E2E담당', contactNumber: '010-0000-0000' }],
  })
  expect(evResp.status(), 'insertEvent 실패').toBe(200)
  const eventCode = ((await evResp.json()).data?.eventCode ?? '') as string
  expect(eventCode.length, 'eventCode 미발급').toBeGreaterThan(0)

  const schResp = await apiPost(request, ctx, '/event/schedule/insertEventSchedule', {
    eventCode,
    eventScheduleCode: `E2E-TR-${Date.now()}`,
    eventDate,
    startDatetime: `${eventDate}0900`,
    endDatetime: `${eventDate}1200`,
    scheduleType: 'MV',
    scheduleName: 'E2E 교통폼 이동일정',
    departurePlaceName: 'E2E 출발지',
    departureLatitude: 37.5665,
    departureLongitude: 126.978,
    arrivalPlaceName: 'E2E 도착지',
    arrivalLatitude: 37.4979,
    arrivalLongitude: 127.0276,
  })
  expect(schResp.status(), 'insertEventSchedule 실패').toBe(200)
  expect((await schResp.json()).success).not.toBe(false)

  return { eventCode, eventDate }
}

describeIfServer('교통수단 등록 모달 — 비행기 폼 (self-cleaning)', () => {
  let eventCode = ''
  let apiCtx: ApiContext = { accessToken: '', apiBaseUrl: '' }

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiCtx.apiBaseUrl, apiCtx.accessToken, eventCode)
  })

  test('AIR 선택 시 한글 항공사 입력·기존 정보 불러오기·등록 버튼 활성화', async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000)

    apiCtx = await loginAdminAndCapture(page)
    expect(apiCtx.accessToken).not.toBe('')

    const seeded = await seedEventWithMoveSchedule(request, apiCtx)
    eventCode = seeded.eventCode

    const search = new URLSearchParams({
      eventCode,
      startDate: seeded.eventDate,
      endDate: seeded.eventDate,
    })

    await page.goto(`/event/transport/list?${search.toString()}`)
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {})
    const currentUrl = page.url()
    if (!currentUrl.includes('/event/transport')) {
      test.skip(true, `인증 리다이렉트 발생: ${currentUrl}`)
      return
    }
    const firstRow = page.locator('tbody tr').first()
    await expect(firstRow, '시드한 이동(MV) 일정 행이 교통 일정 목록에 노출되어야 함').toBeVisible({
      timeout: 30_000,
    })
    await firstRow.click()

    await page.getByRole('button', { name: '교통수단 등록' }).click()

    const dialog = page.getByRole('dialog').filter({ hasText: '교통수단 등록' })
    await expect(dialog).toBeVisible()

    const radios = dialog.getByRole('radio')
    await expect(radios).toHaveCount(2)
    await radios.nth(1).click()

    await expect(dialog.getByRole('button', { name: '기존 정보 불러오기' })).toBeVisible()

    await dialog.getByPlaceholder('항공사 입력').fill('대한항공')
    await dialog.getByPlaceholder('항공편 번호 입력').fill('KE001')
    await dialog.getByPlaceholder('좌석 수 입력').fill('180')
    await dialog.getByPlaceholder('숫자 입력').fill('60')

    await expect(dialog.getByRole('button', { name: '등록', exact: true })).toBeEnabled()
  })
})
