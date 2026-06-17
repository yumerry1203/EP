/**
 * 행사관리 · 공유된 일정 옵션만 체크 시 "전체 참가" 차단 UI E2E — 회귀 가드
 *
 * QA: "옵션일정 체크 후 전체 참가를 누르면 막기만 해야 하는데, 체크하지 않은 일반일정을
 *   전체참가로 바꿔버림". 기대값 = 체크하지 않은 일반일정은 전체참가로 바뀌지 않고 차단만.
 *
 * 행사·일반일정·옵션세트/아이템·참가자 시드·일반일정 전체참가·공유는 API로 결정적 셋업(UI 날짜
 * 피커 우회), "옵션 자식만 체크 → 전체 참가" 동작만 UI 로 구동. self-cleaning(afterAll updateStateEvent).
 *
 * 검증 핵심:
 *  1) 옵션 자식만 체크하고 "전체 참가" 클릭 → 차단 안내(alert.info) 노출.
 *  2) updateEventScheduleParticipant 가 호출되지 **않음** → 체크 안 한 일반일정이 바뀌지 않음.
 *  3) 일반일정 체크박스는 여전히 미체크.
 *
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-schedule-full-participation.spec.ts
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

const PARTICIPANT_UPDATE_EP = '/event/schedule/participant/updateEventScheduleParticipant'

describeIfServer('행사관리 · 공유된 일정 옵션 전체참가 차단 (self-cleaning)', () => {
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

  test('옵션 자식만 체크 후 전체참가 → 차단만, 일반일정 미변경', async ({ page, request }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    const eventDate = ymd(8)

    await test.step('로그인 + API 셋업 (행사·일반일정·옵션세트·참가자·전체참가·공유)', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      expect(accessToken.length).toBeGreaterThan(0)

      // 단일일 행사 — 모든 행사일에 일정이 있어야 공유 가능(DATE_WITHOUT_SCHEDULE 방지)
      const evResp = await api(request, '/event/insertEvent', {
        eventTitle: `E2E_FULLPART_${Date.now()}`,
        startDate: eventDate,
        endDate: eventDate,
        eventDeadlineDate: ymd(5),
        eventLocation: 'E2E 전체참가 검증 장소',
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

      // 일반일정 1건 — "체크하지 않은 일반일정"(전체참가로 바뀌면 안 됨)
      const schResp = await api(request, '/event/schedule/insertEventSchedule', {
        eventCode,
        eventScheduleCode: `E2E-FP-${Date.now()}`,
        eventDate,
        startDatetime: `${eventDate}0900`,
        endDatetime: `${eventDate}1200`,
        scheduleType: 'MV',
        scheduleName: 'E2E 일반일정',
        departurePlaceName: 'E2E 출발지',
        departureLatitude: 37.5665,
        departureLongitude: 126.978,
        arrivalPlaceName: 'E2E 도착지',
        arrivalLatitude: 37.4979,
        arrivalLongitude: 127.0276,
      })
      expect(schResp.status()).toBe(200)
      expect((await schResp.json()).success).not.toBe(false)

      // 옵션일정 세트(전체 대상) — 공유 후 체크 대상
      const optSetResp = await api(request, '/event/option-schedule/insertEventOptionScheduleSet', {
        eventCode,
        eventDate,
        optionScheduleName: 'E2E 옵션세트',
        allTargetYn: 'Y',
        // 아이템 상세 시간(1300~1400, 1500~1600)을 모두 포함해야 함 (server 37160)
        startDatetime: `${eventDate}1300`,
        endDatetime: `${eventDate}1700`,
        // 옵션일정 마감일은 행사 마감일(ymd(5)) 이후일 수 없음 (server 37154)
        registrationDeadlineDate: ymd(5),
      })
      const optSetBody = await optSetResp.json()
      expect(optSetResp.status(), `optSet body: ${JSON.stringify(optSetBody)}`).toBe(200)
      const optionScheduleNo = optSetBody.data?.optionScheduleNo as number | undefined
      expect(optionScheduleNo, `optSet body: ${JSON.stringify(optSetBody)}`).toBeTruthy()

      // 옵션 세트는 활성 아이템 2건 이상이어야 공유 가능 (server OPTION_SET_INSUFFICIENT_ITEMS)
      const insertOptionItem = async (idx: number, start: string, end: string) => {
        const resp = await api(
          request,
          '/event/option-schedule/item/insertEventOptionScheduleItem',
          {
            optionScheduleNo,
            itemName: `E2E 옵션아이템${idx}`,
            maxParticipantCount: 10,
            detailList: [
              {
                startDatetime: `${eventDate}${start}`,
                endDatetime: `${eventDate}${end}`,
                scheduleType: 'ET',
                departurePlaceName: `E2E 옵션장소${idx}`,
              },
            ],
          },
        )
        const body = await resp.json()
        expect(resp.status(), `optItem${idx} body: ${JSON.stringify(body)}`).toBe(200)
        expect(body.success, `optItem${idx} body: ${JSON.stringify(body)}`).not.toBe(false)
      }
      await insertOptionItem(1, '1300', '1400')
      await insertOptionItem(2, '1500', '1600')

      // 실제 저장된 일반일정 코드 추출
      const listResp = await api(request, '/event/schedule/getEventScheduleList', {
        eventCode,
        includeCancelledYn: 'N',
      })
      const groups = (await listResp.json()).data as Array<{ scheduleList: Record<string, unknown>[] }>
      const rows = (groups ?? []).flatMap((g) => g.scheduleList ?? [])
      const normal = rows.find((r) => r.scheduleClassification !== 'OPTION')
      const scheduleCode = (normal?.scheduleCode ?? normal?.eventScheduleCode) as string
      expect(scheduleCode?.length ?? 0).toBeGreaterThan(0)

      // 참가자 1명 시드(마스킹 해제→초대→P 승격) — shareCheck PARTICIPANT_NOT_REGISTERED 해소 전제
      const seeded = await seedEventParticipantViaApi(page, request, apiBaseUrl, accessToken, eventCode)
      if (!seeded) {
        test.skip(true, '참가자 시드 실패(가용 구성원 없음 또는 마스킹 rate limit) — 환경 제약')
      }

      // 일반일정 전체참가(participantScope=ALL) → 공유 사전조건 충족
      const partResp = await api(request, PARTICIPANT_UPDATE_EP, {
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

    await test.step('일정관리 진입 — 공유 완료 + 옵션 체크박스 노출 확인', async () => {
      await expandFirstScheduleDay(page, eventCode)
      await expect(page.getByText('일정 공유 완료', { exact: true })).toBeVisible({ timeout: 20_000 })
    })

    await test.step('옵션 자식만 체크 → 전체 참가 클릭 → 차단만 (참가자 API 미호출)', async () => {
      // 옵션 자식 체크박스(공유 후 노출). API 세트 경로=option-api-{no}-{id}, 단일 옵션 경로=option-{id}
      const optionCheckbox = page.locator('[id^="option-"]').first()
      await expect(optionCheckbox).toBeVisible({ timeout: 15_000 })

      // 일반일정 체크박스 — 비교용(미체크 유지 확인)
      const normalCheckbox = page.locator('[id^="schedule-"]').first()
      await expect(normalCheckbox).toBeVisible({ timeout: 10_000 })

      await optionCheckbox.click()
      await expect(optionCheckbox).toHaveAttribute('data-state', 'checked', { timeout: 5_000 })
      // 일반일정은 체크하지 않았으므로 unchecked 유지
      await expect(normalCheckbox).toHaveAttribute('data-state', 'unchecked')

      // 전체 참가 클릭 시점부터 participant update API 호출 여부 감시
      let participantApiCalled = false
      page.on('request', (req) => {
        if (req.url().includes(PARTICIPANT_UPDATE_EP) && req.method() === 'POST') {
          participantApiCalled = true
        }
      })

      const fullBtn = page.getByRole('button', { name: '전체 참가', exact: true })
      await expect(fullBtn).toBeEnabled({ timeout: 10_000 })
      await fullBtn.click()

      // 차단 안내(alert.info) — "옵션일정은 전체참가 설정이 불가해요"
      await clickAlert(page, '확인', /옵션일정은 전체참가 설정이 불가/)

      // 핵심: 참가자 변경 API 가 한 번도 호출되지 않아야 함 → 일반일정 미변경
      expect(participantApiCalled, 'updateEventScheduleParticipant 가 호출되면 안 됨(차단만)').toBe(false)

      // 일반일정 체크박스는 여전히 미체크
      await expect(normalCheckbox).toHaveAttribute('data-state', 'unchecked')
    })
  })
})
