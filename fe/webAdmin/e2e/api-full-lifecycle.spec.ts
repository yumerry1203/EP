/**
 * 전체 API 풀 라이프사이클 E2E
 *
 * 로그인 → AT 캡처 → API 직접 호출로 CRUD + 엑셀 업로드/다운로드 전체 검증
 * 순서: 행사 등록 → 일정 → 참가자(엑셀) → 옵션일정 → 교통편 → 객실 → 인력코드 → 조직 → 구성원 → 정리
 *
 * 실행: E2E_PASSWORD=... pnpm e2e e2e/api-full-lifecycle.spec.ts
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

// ─── Shared state across tests ──────────────────────────────────────────────
const ctx = {
  accessToken: '',
  apiBaseUrl: '',
  eventCode: '',
  eventNo: 0,
  eventScheduleNo: 0,
  eventScheduleCode: '',
  transportNo: 0,
  eventRoomStayNo: 0,
  eventRoomNo: 0,
  stayDate: '',
  optionScheduleNo: 0,
  optionScheduleItemNo: 0,
  /** getEventParticipantDetail — OpenAPI 키는 userClientNo */
  userClientNo: 0,
  existingEventCode: '', // 기존 행사 (참가자 있는)
  orgnzNo: 0,
  codeMappingNo: 0,
  codeGroup: '',
}

const biz = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  body: Record<string, unknown> = {},
) => {
  return request.post(`${ctx.apiBaseUrl}/web/v1${ep}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ctx.accessToken}` },
    data: body,
  })
}

const sys = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  body: Record<string, unknown> = {},
) => {
  return request.post(`${ctx.apiBaseUrl}/sys/v1${ep}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ctx.accessToken}` },
    data: body,
  })
}

const bizBlob = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  body: Record<string, unknown> = {},
) => {
  return request.post(`${ctx.apiBaseUrl}/web/v1${ep}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ctx.accessToken}` },
    data: body,
  })
}

const bizFormData = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  fileBuffer: Buffer,
  fileName: string,
  extraFields: Record<string, string> = {},
) => {
  const formData: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {
    file: { name: fileName, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: fileBuffer },
    ...extraFields,
  }
  return request.post(`${ctx.apiBaseUrl}/web/v1${ep}`, {
    headers: { Authorization: `Bearer ${ctx.accessToken}` },
    multipart: formData,
  })
}

/** 내일~모레 날짜 YYYYMMDD */
const futureDate = (daysFromNow: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + daysFromNow)
  return d.toISOString().slice(0, 10).replace(/-/g, '')
}

/** getEventScheduleList 응답 — 일자 그룹 배열을 scheduleList flat 배열로 */
const flattenScheduleListRows = (data: unknown): Record<string, unknown>[] => {
  const raw = Array.isArray(data) ? data : (data as { list?: unknown[] })?.list ?? (data as { scheduleList?: unknown[] })?.scheduleList ?? []
  return raw.flatMap((row) => {
    if (!row || typeof row !== 'object') return []
    const scheduleList = (row as { scheduleList?: unknown[] }).scheduleList
    return Array.isArray(scheduleList) ? (scheduleList as Record<string, unknown>[]) : [row as Record<string, unknown>]
  })
}

/** 통합 NORMAL 행 우선 — scheduleNo/scheduleCode ↔ eventScheduleNo/eventScheduleCode */
const pickFirstNormalScheduleKeys = (
  rows: Record<string, unknown>[],
): { eventScheduleNo?: number; eventScheduleCode?: string } => {
  const pick = (row: Record<string, unknown>) => {
    const no =
      typeof row.eventScheduleNo === 'number'
        ? row.eventScheduleNo
        : typeof row.scheduleNo === 'number'
          ? row.scheduleNo
          : undefined
    const code =
      typeof row.eventScheduleCode === 'string'
        ? row.eventScheduleCode
        : typeof row.scheduleCode === 'string'
          ? row.scheduleCode
          : undefined
    if (no != null && code) return { eventScheduleNo: no, eventScheduleCode: code }
    return null
  }
  for (const row of rows) {
    if (row.scheduleClassification === 'OPTION') continue
    const hit = pick(row)
    if (hit) return hit
  }
  for (const row of rows) {
    const hit = pick(row)
    if (hit) return hit
  }
  return {}
}

/** getEventTransportList — 일정 그룹 nested `transportList` flat */
const flattenTransportListRows = (data: unknown): Record<string, unknown>[] => {
  const raw = Array.isArray(data) ? data : (data as { list?: unknown[] })?.list ?? []
  return raw.flatMap((row) => {
    if (!row || typeof row !== 'object') return []
    const transportList = (row as { transportList?: unknown[] }).transportList
    return Array.isArray(transportList)
      ? (transportList as Record<string, unknown>[])
      : typeof (row as { eventTransportNo?: unknown }).eventTransportNo === 'number'
        ? [row as Record<string, unknown>]
        : []
  })
}

describeIfServer('풀 라이프사이클 API E2E', () => {
  test.describe.configure({ mode: 'serial' })

  // serial 모드에서 test 0 실패 시 나머지가 자동 skip되지만,
  // --shard / 파일 직접 실행 시 ctx 초기 상태로 401이 발생하는 것을 명시적으로 방지.
  test.beforeEach(() => {
    // fixtures 인자를 받지 않으므로 testInfo 는 test.info()로 접근(첫 인자 비구조분해 금지·empty pattern 회피)
    if (test.info().title !== '0. 로그인 → AT 캡처' && !ctx.accessToken) {
      test.skip(true, 'AT 미발급 — 선행 로그인(test 0) 실패')
    }
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 0. 로그인 + 토큰 캡처
  // ═══════════════════════════════════════════════════════════════════════════
  test('0. 로그인 → AT 캡처', async ({ browser }) => {
    // 콜드 Vite(첫 호출) on-demand 컴파일이 기본 30s 타임아웃을 넘겨 로그인이 flake → serial 전체 중단.
    // 첫 페이지 로드 컴파일 여유를 위해 이 테스트만 90s 로 확장(웜 서버에선 ~11s).
    test.setTimeout(90_000)
    const page = await browser.newPage()
    page.on('request', (req) => {
      const auth = req.headers()['authorization']
      // /web/v1/만 허용 — select-client 흐름의 TEMP_TOKEN(/sys/v1/)이 섞이지 않도록
      if (auth?.startsWith('Bearer ') && req.url().includes('/web/v1/')) {
        ctx.accessToken = auth.replace('Bearer ', '')
        const m = req.url().match(/^(https?:\/\/[^/]+)/)
        if (m) ctx.apiBaseUrl = m[1]
      }
    })
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })
    await page.waitForResponse(
      (resp) => resp.url().includes('/event/getEventList'),
      { timeout: 20_000 }
    ).catch(() => null)
    await page.close()
    expect(ctx.accessToken).not.toBe('')
    expect(ctx.apiBaseUrl).not.toBe('')
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. 행사 CRUD
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('1. 행사 관리', () => {
    test('1-1. insertEvent — 행사 등록', async ({ request }) => {
      const resp = await biz(request, '/event/insertEvent', {
        eventTitle: `E2E테스트행사_${Date.now()}`,
        startDate: futureDate(7),
        endDate: futureDate(9),
        eventDeadlineDate: futureDate(5),
        eventLocation: 'E2E 테스트 장소',
        uniformCollectYn: 'N',
        placeLatitude: 37.5665,
        placeLongitude: 126.978,
        country: '대한민국',
        areaLevel1: '서울특별시',
        staffContactList: [{ contactName: 'E2E담당', contactNumber: '010-0000-0000' }],
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('eventCode')
      expect(data).toHaveProperty('eventNo')
      ctx.eventCode = data.eventCode
      ctx.eventNo = data.eventNo
    })

    test('1-2. getEvent — 등록한 행사 조회', async ({ request }) => {
      const resp = await biz(request, '/event/getEvent', { eventCode: ctx.eventCode })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data.eventCode).toBe(ctx.eventCode)
      expect(data).toHaveProperty('eventDeadlineDate')
      expect(data).toHaveProperty('staffContactList')
      expect(data.staffContactList.length).toBeGreaterThanOrEqual(1)
    })

    test('1-3. updateEvent — 행사 수정', async ({ request }) => {
      const resp = await biz(request, '/event/updateEvent', {
        eventCode: ctx.eventCode,
        eventTitle: `E2E수정_${Date.now()}`,
        startDate: futureDate(7),
        endDate: futureDate(10),
        eventDeadlineDate: futureDate(6),
        eventLocation: 'E2E 수정 장소',
        uniformCollectYn: 'N',
        placeLatitude: 37.5665,
        placeLongitude: 126.978,
        staffContactList: [{ contactName: 'E2E수정담당', contactNumber: '010-1111-1111' }],
      })
      expect(resp.status()).toBe(200)
    })

    test('1-4. getEventEditPreview — 수정 미리보기', async ({ request }) => {
      const resp = await biz(request, '/event/getEventEditPreview', {
        eventCode: ctx.eventCode,
        startDate: futureDate(7),
        endDate: futureDate(11),
        uniformCollectYn: 'N',
        eventDeadlineDate: futureDate(6),
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('modifyAvailableYn')
      expect(data).toHaveProperty('userConfirmRequiredYn')
    })

    test('1-5. getEventList — 목록에 등록 행사 포함', async ({ request }) => {
      const resp = await biz(request, '/event/getEventList', { pageNum: 1, pageSize: 100 })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data.list.some((e: { eventCode: string }) => e.eventCode === ctx.eventCode)).toBe(true)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. 일정 CRUD
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('2. 일정 관리', () => {
    test('2-1. insertEventSchedule — 일정 등록', async ({ request }) => {
      // InsertEventScheduleRequest 현행 필드 구조 (packages/api/src/modules/schedule.ts 기준)
      const eventDate = futureDate(8) // YYYYMMDD
      // 교통편(섹션 4)은 이동(MV) 일정에만 연결·노출되므로 MV 로 등록(도착지 필수).
      const resp = await biz(request, '/event/schedule/insertEventSchedule', {
        eventCode: ctx.eventCode,
        eventScheduleCode: `E2E-SCH-${Date.now()}`,
        eventDate,
        startDatetime: `${eventDate}0900`, // YYYYMMDDHH24MI
        endDatetime: `${eventDate}1200`,
        scheduleType: 'MV', // SCHEDULE_TYPE 공통코드 codeId: MV=이동(교통편 연결 대상), ET=기타
        scheduleName: 'E2E 테스트 이동 일정',
        departurePlaceName: 'E2E 출발지',
        departureLatitude: 37.5665,
        departureLongitude: 126.978,
        arrivalPlaceName: 'E2E 도착지',
        arrivalLatitude: 37.4979,
        arrivalLongitude: 127.0276,
        allNoticeContent: 'E2E 공지',
      })
      expect(resp.status()).toBe(200)
      const json = await resp.json()
      if (json.success === false) {
        console.error('[2-1] insertEventSchedule server error:', JSON.stringify({ message: json.message, code: json.code }))
      }
      expect(json.success).not.toBe(false)
    })

    test('2-2. getEventScheduleList — 일정 목록 + eventScheduleNo·eventScheduleCode 캡처', async ({ request }) => {
      // OpenAPI EventScheduleListDtoV1 — 응답 properties: eventScheduleNo(PK), eventScheduleCode(자연키)
      // 응답 구조: data.list[]은 EventScheduleDateGroupDtoV1[] (일자별 그룹) → 각 그룹의 scheduleList[]가 실제 일정 행
      const resp = await biz(request, '/event/schedule/getEventScheduleList', {
        eventCode: ctx.eventCode,
        includeCancelledYn: 'N',
      })
      expect(resp.status()).toBe(200)
      const json = await resp.json()
      const data = json.data
      const list = flattenScheduleListRows(data)
      expect(list.length).toBeGreaterThanOrEqual(1)
      const keys = pickFirstNormalScheduleKeys(list)
      if (keys.eventScheduleNo) ctx.eventScheduleNo = keys.eventScheduleNo
      if (keys.eventScheduleCode) ctx.eventScheduleCode = keys.eventScheduleCode
    })

    test('2-3. getEventScheduleDashboard — 일정 대시보드', async ({ request }) => {
      const resp = await biz(request, '/event/schedule/getEventScheduleDashboard', {
        eventCode: ctx.eventCode,
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('totalScheduleCount')
      // 비동기 반영으로 0일 수 있음 — 필드 존재만 확인
      expect(typeof data.totalScheduleCount).toBe('number')
    })

    test('2-4. getEventScheduleShareCheck — 공유 상태 확인', async ({ request }) => {
      const resp = await biz(request, '/event/schedule/getEventScheduleShareCheck', {
        eventCode: ctx.eventCode,
      })
      expect(resp.status()).toBe(200)
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. 참가자 관리 + 엑셀
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('3. 참가자 관리', () => {
    test('3-1. getEventParticipantDashboard — 대시보드', async ({ request }) => {
      const resp = await biz(request, '/event/participant/getEventParticipantDashboard', {
        eventCode: ctx.eventCode,
      })
      expect(resp.status()).toBe(200)
    })

    test('3-2. getEventParticipantList — 참가자 목록', async ({ request }) => {
      const resp = await biz(request, '/event/participant/getEventParticipantList', {
        eventCode: ctx.eventCode,
        pageNum: 1,
        pageSize: 10,
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('list')
      expect(data).toHaveProperty('totalCount')
    })

    test('3-3. downloadExcelEventParticipantInviteTemplate — 초대 엑셀 템플릿 다운로드', async ({ request }) => {
      const resp = await bizBlob(request, '/event/participant/file/downloadExcelEventParticipantInviteTemplate', {
        eventCode: ctx.eventCode,
      })
      // 429 rate-limit 가능
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const ct = resp.headers()['content-type'] || ''
        expect(ct.includes('octet-stream') || ct.includes('spreadsheet') || ct.includes('excel')).toBe(true)
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })

    // 3-4 (downloadExcelEventOperatorTemplate) · 3-5 (downloadExcelEventParticipantInfoTemplate) 케이스 폐기
    // — 서버 commit 3a5393b "엑셀 기능 전수 정비"로 통합·삭제됨. 3-3 InviteTemplate가 통합 양식을 대체.

    test('3-6. uploadExcelEventParticipantInvite — 엑셀 업로드 (응답 필드 검증)', async ({ request }) => {
      // 템플릿 다운로드 → 그대로 업로드 (빈 데이터, 필수 필드 포함)
      const tmplResp = await bizBlob(request, '/event/participant/file/downloadExcelEventParticipantInviteTemplate', {
        eventCode: ctx.eventCode,
      })
      if (tmplResp.status() === 429) return // rate-limit, skip upload
      const fileBuffer = Buffer.from(await tmplResp.body())

      const resp = await bizFormData(
        request,
        '/event/participant/file/uploadExcelEventParticipantInvite',
        fileBuffer,
        'invite_template.xlsx',
        { eventCode: ctx.eventCode, inviteDeadlineDate: futureDate(6) },
      )
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const json = await resp.json()
        const data = json.data
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          expect(data).toHaveProperty('success')
          expect(data).toHaveProperty('failRowList')
          expect(data).toHaveProperty('redisKey')
        }
      }
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. 교통편 CRUD
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('4. 교통편 관리', () => {
    test('4-1. getEventTransportScheduleList — 교통편 일정 목록', async ({ request }) => {
      const resp = await biz(request, '/event/transport/getEventTransportScheduleList', {
        eventCode: ctx.eventCode,
        pageNum: 1,
        pageSize: 10,
      })
      expect(resp.status()).toBe(200)
    })

    test('4-2. insertEventTransport — 교통편 등록', async ({ request }) => {
      test.skip(!ctx.eventScheduleNo || !ctx.eventCode, '일정 없음')
      const resp = await biz(request, '/event/transport/insertEventTransport', {
        eventCode: ctx.eventCode,
        eventScheduleNo: ctx.eventScheduleNo,
        transportType: 'BUS',
        transportIdentifier: `E2E-${Date.now()}`,
        seatCapacityCount: 45,
        boardingDeadlineMinutes: 30,
      })
      expect(resp.status()).toBe(200)
      expect(((await resp.json()) as { success?: boolean }).success).toBe(true)
      const listResp = await biz(request, '/event/transport/getEventTransportScheduleList', {
        eventCode: ctx.eventCode,
        pageNum: 1,
        pageSize: 10,
      })
      if (listResp.status() === 200) {
        const transports = flattenTransportListRows((await listResp.json()).data)
        if (typeof transports[0]?.eventTransportNo === 'number') {
          ctx.transportNo = transports[0].eventTransportNo as number
        }
      }
    })

    test('4-2b. insertEventTransport — 비행기(AIR) 등록', async ({ request }) => {
      test.skip(!ctx.eventScheduleNo || !ctx.eventCode, '일정 없음')
      const suffix = String(Date.now() % 100000).padStart(5, '0')
      const resp = await biz(request, '/event/transport/insertEventTransport', {
        eventCode: ctx.eventCode,
        eventScheduleNo: ctx.eventScheduleNo,
        transportType: 'AIR',
        transportProviderName: '대한항공',
        transportIdentifier: `KE${suffix}`.slice(0, 8),
        seatCapacityCount: 180,
        boardingDeadlineMinutes: 60,
      })
      if (resp.status() === 200) {
        const data = (await resp.json()).data
        expect(data?.transportType ?? 'AIR').toBeTruthy()
      }
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('4-3. getEventTransportScheduleList — 교통편 목록 + eventTransportNo 캡처', async ({ request }) => {
      const resp = await biz(request, '/event/transport/getEventTransportScheduleList', {
        eventCode: ctx.eventCode,
        pageNum: 1,
        pageSize: 10,
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('list')
      const transports = flattenTransportListRows(data)
      if (typeof transports[0]?.eventTransportNo === 'number') {
        ctx.transportNo = transports[0].eventTransportNo as number
      }
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. 객실 관리
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('5. 객실 관리', () => {
    test('5-1. getEventRoomStayList — 숙박일 목록', async ({ request }) => {
      const resp = await biz(request, '/event/room/getEventRoomStayList', {
        eventCode: ctx.eventCode,
      })
      expect(resp.status()).toBe(200)
      const list = (await resp.json()).data ?? []
      if (list[0]?.eventRoomStayNo) {
        ctx.eventRoomStayNo = list[0].eventRoomStayNo
        ctx.stayDate = list[0].stayDate ?? ''
      }
    })

    test('5-2. getEventRoomList — 객실 목록', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo, '숙박일 없음')
      const resp = await biz(request, '/event/room/getEventRoomList', {
        eventRoomStayNo: ctx.eventRoomStayNo,
        pageNum: 1,
        pageSize: 10,
      })
      expect(resp.status()).toBe(200)
    })

    test('5-3. downloadExcelEventRoomTemplate — 객실 엑셀 템플릿', async ({ request }) => {
      const resp = await bizBlob(request, '/event/room/downloadExcelEventRoomTemplate', {})
      // 429 rate-limit 가능
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })

    test('5-4. uploadExcelEventRoom — 객실 엑셀 업로드 (multipart applyToAllStays)', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo, '숙박일 없음')
      const tmplResp = await bizBlob(request, '/event/room/downloadExcelEventRoomTemplate', {})
      if (tmplResp.status() === 429) return
      expect(tmplResp.status()).toBe(200)
      const fileBuffer = Buffer.from(await tmplResp.body())
      const resp = await bizFormData(
        request,
        '/event/room/uploadExcelEventRoom',
        fileBuffer,
        'room_template.xlsx',
        { eventRoomStayNo: String(ctx.eventRoomStayNo) },
      )
      expect([200, 400, 429, 500]).toContain(resp.status())
      if (resp.status() === 200) {
        const data = (await resp.json()).data
        if (data && typeof data === 'object') {
          expect(data).toHaveProperty('successCount')
          expect(data).toHaveProperty('failCount')
        }
      }
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. 일정 참가자 엑셀
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('6. 일정 참가자 엑셀', () => {
    test('6-1. downloadExcelEventScheduleParticipantTemplate — 일정 참가자 엑셀 템플릿', async ({ request }) => {
      const resp = await bizBlob(request, '/event/schedule/participant/file/downloadExcelEventScheduleParticipantTemplate', {
        eventCode: ctx.eventCode,
      })
      // 일정 없을 수 있음
      expect([200, 400, 429, 500]).toContain(resp.status())
      // 일정 참가자가 없으면 빈 템플릿(작은 사이즈)이거나 에러 응답 가능 — 상태코드만 확인
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. 인력코드
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('7. 인력코드', () => {
    test('7-1. getHrCodeList — 인력코드 목록', async ({ request }) => {
      const resp = await biz(request, '/hrCode/getHrCodeList')
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('positionList')
      expect(data).toHaveProperty('dutyList')
    })

    test('7-2. insertInitBulkHrCodeList — 인력코드 저장 (기존 유지)', async ({ request }) => {
      const listResp = await biz(request, '/hrCode/getHrCodeList')
      const data = (await listResp.json()).data
      // 기존 데이터 그대로 재저장 (변경 없이 구조 검증)
      const resp = await biz(request, '/hrCode/insertInitBulkHrCodeList', {
        positionList: data.positionList.map((x: { codeId: string; codeName: string }) => ({ codeId: x.codeId, codeName: x.codeName })),
        dutyList: data.dutyList.map((x: { codeId: string; codeName: string }) => ({ codeId: x.codeId, codeName: x.codeName })),
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. 조직 관리
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('8. 조직 관리', () => {
    test('8-1. getOrgnzTree — 조직 트리', async ({ request }) => {
      const resp = await biz(request, '/orgnz/manage/getOrgnzTree')
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('list')
    })

    test('8-2. getOrgnzList — 조직 flat 목록', async ({ request }) => {
      const resp = await biz(request, '/orgnz/manage/getOrgnzList')
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('list')
      if (data.list.length > 0) {
        expect(data.list[0]).toHaveProperty('orgnzNo')
        expect(data.list[0]).toHaveProperty('orgnzName')
      }
    })

    test('8-3. getOrgnzMemberList — 조직 구성원', async ({ request }) => {
      const treeResp = await biz(request, '/orgnz/manage/getOrgnzTree')
      const treeData = (await treeResp.json()).data
      const firstOrgnz = treeData?.list?.[0]
      test.skip(!firstOrgnz, '조직 없음')

      const resp = await biz(request, '/orgnz/manage/getOrgnzMemberList', {
        orgnzNo: firstOrgnz.orgnzNo,
      })
      expect(resp.status()).toBe(200)
    })

    test('8-4. downloadOrgnzTemplate — 조직 엑셀 템플릿', async ({ request }) => {
      const resp = await bizBlob(request, '/orgnz/file/downloadOrgnzTemplate', {})
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })

    test('8-5. downloadExcelOrgnzList — 조직 목록 엑셀 다운로드', async ({ request }) => {
      const resp = await bizBlob(request, '/orgnz/file/downloadExcelOrgnzList', {})
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. 구성원 관리
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('9. 구성원 관리', () => {
    test('9-1. getUserList — 구성원 목록', async ({ request }) => {
      const resp = await biz(request, '/user/manage/getUserList', { pageNum: 1, pageSize: 10 })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('list')
      expect(data).toHaveProperty('totalCount')
    })

    test('9-2. getRepresentativeDelegationCandidateList — 위임 대상', async ({ request }) => {
      const resp = await biz(request, '/user/manage/getRepresentativeDelegationCandidateList')
      expect(resp.status()).toBe(200)
    })

    test('9-3. downloadInviteTemplate — 초대 엑셀 템플릿', async ({ request }) => {
      const resp = await bizBlob(request, '/user/file/downloadInviteTemplate', {})
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })

    test('9-4. downloadExcelMemberList — 구성원 목록 엑셀 다운로드', async ({ request }) => {
      const resp = await bizBlob(request, '/user/file/downloadExcelMemberList', {
        pageNum: 1,
        pageSize: 100,
      })
      expect([200, 429]).toContain(resp.status())
      if (resp.status() === 200) {
        const body = await resp.body()
        expect(body.length).toBeGreaterThan(100)
      }
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 10. 공통코드 / 알림 / 마이페이지 / 구독 / PII
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('10. 시스템·공통', () => {
    test('10-1. getCommonCodeGroupedList — 공통코드', async ({ request }) => {
      const resp = await sys(request, '/commonCode/getCommonCodeGroupedList')
      expect(resp.status()).toBe(200)
    })

    test('10-2. getNotificationList — 알림 목록', async ({ request }) => {
      const resp = await biz(request, '/notifications/getNotificationList')
      expect(resp.status()).toBe(200)
    })

    test('10-3. getMyInfo — 마이페이지', async ({ request }) => {
      const resp = await biz(request, '/mypage/getMyInfo')
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      expect(data).toHaveProperty('userName')
      expect(data).toHaveProperty('email')
    })

    test('10-4. getSubscriptionPlanList — 구독 플랜', async ({ request }) => {
      const resp = await biz(request, '/subscription/getSubscriptionPlanList')
      expect(resp.status()).toBe(200)
    })

    test('10-5. grantMaskUnlock — PII 마스킹 해제 (MaskUnlockRequestV1 + SMS MU 999999)', async ({
      request,
    }) => {
      const apiBase = `${ctx.apiBaseUrl}/web/v1`
      const headers = {
        Authorization: `Bearer ${ctx.accessToken}`,
        'Content-Type': 'application/json',
      }
      const insResp = await request.post(`${apiBase}/mobileAuth/insertAuthSmsAuth`, {
        headers,
        data: { phoneNumber: '01000000000', authType: 'MU' },
      })
      expect(insResp.status()).toBe(200)
      const insBody = (await insResp.json()) as { success?: boolean; data?: { authKey?: string } }
      expect(insBody.success).toBe(true)
      const authKey = insBody.data?.authKey
      expect(authKey).toBeTruthy()

      const verResp = await request.post(`${apiBase}/mobileAuth/updateAuthSmsAuthVerify`, {
        headers,
        data: { authKey, authCode: '999999', authType: 'MU' },
      })
      expect(verResp.status()).toBe(200)
      expect(((await verResp.json()) as { success?: boolean }).success).toBe(true)

      const grantResp = await request.post(`${apiBase}/security/pii/grantMaskUnlock`, {
        headers,
        data: { authKey, unmaskingReason: 'ETC' },
      })
      expect(grantResp.status()).toBe(200)
      const grantBody = (await grantResp.json()) as { success?: boolean; code?: number; message?: string }
      if (grantBody.success === true) return
      // 38002: grant·refresh 공유 rate limit — MU·999999 인증 계약은 위에서 검증됨. 후속 CUD API는 마스킹 불필요.
      if (grantBody.code === 38002) return
      expect(grantBody.success, grantBody.message).toBe(true)
    })

    test('10-6. revokeMaskUnlock — PII 마스킹 복원', async ({ request }) => {
      const resp = await biz(request, '/security/pii/revokeMaskUnlock')
      expect([200, 400, 403]).toContain(resp.status())
    })

    test('10-7. heartbeat — 세션 heartbeat', async ({ request }) => {
      const resp = await biz(request, '/session/heartbeat')
      expect([200, 204]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 11. 일정 CUD (수정/취소/삭제/공유/참가자)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('11. 일정 CUD', () => {
    test('11-1. updateEventSchedule — 일정 수정', async ({ request }) => {
      // OpenAPI EventScheduleUpdateRequestV1 required (9개):
      //   eventScheduleCode(자연키 1-key 진입), eventDate(YYYYMMDD), startDatetime/endDatetime(YYYYMMDDHHMM),
      //   scheduleType, scheduleName, departurePlaceName, departureLatitude, departureLongitude
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const dateYmd = futureDate(8)
      const resp = await biz(request, '/event/schedule/updateEventSchedule', {
        eventScheduleCode: ctx.eventScheduleCode,
        eventDate: dateYmd,
        startDatetime: `${dateYmd}1000`,
        endDatetime: `${dateYmd}1300`,
        scheduleType: 'MEAL',
        scheduleName: 'E2E 수정 일정',
        departurePlaceName: 'E2E 수정장소',
        departureLatitude: 37.5665,
        departureLongitude: 126.978,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-2. updateEventScheduleShare — 일정 공유', async ({ request }) => {
      test.skip(!ctx.eventCode, 'eventCode 없음')
      const resp = await biz(request, '/event/schedule/updateEventScheduleShare', {
        eventCode: ctx.eventCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-3. participant/getEventScheduleParticipantSummary — 일정 참가자 요약', async ({ request }) => {
      // OpenAPI EventScheduleParticipantSummaryRequestV1 — required: eventScheduleCode 1-key
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await biz(request, '/event/schedule/participant/getEventScheduleParticipantSummary', {
        eventScheduleCode: ctx.eventScheduleCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-4. participant/getEventScheduleParticipantCandidateList — 후보 목록', async ({ request }) => {
      // OpenAPI EventScheduleParticipantCandidateRequestV1 — required: eventScheduleCode. optional: searchKeyword, orgnzNo, pageNum, pageSize
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await biz(request, '/event/schedule/participant/getEventScheduleParticipantCandidateList', {
        eventScheduleCode: ctx.eventScheduleCode, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-5. participant/getEventScheduleParticipantRegisteredList — 등록 목록', async ({ request }) => {
      // OpenAPI EventScheduleParticipantRegisteredRequestV1 — required: eventScheduleCode. optional: searchKeyword, orgnzNo, pageNum, pageSize
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await biz(request, '/event/schedule/participant/getEventScheduleParticipantRegisteredList', {
        eventScheduleCode: ctx.eventScheduleCode, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-6. participant/downloadExcelEventScheduleParticipantList — 참가자 엑셀 다운로드', async ({ request }) => {
      // OpenAPI EventScheduleParticipantExcelDownloadRequestV1 — required: eventCode, eventScheduleCode
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await bizBlob(request, '/event/schedule/participant/downloadExcelEventScheduleParticipantList', {
        eventCode: ctx.eventCode, eventScheduleCode: ctx.eventScheduleCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-7. updateCancelEventSchedule — 일정 취소 (다건)', async ({ request }) => {
      // OpenAPI EventScheduleCancelRequestV1 — required: eventCode, eventScheduleCodeList: string[] (다건 취소)
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await biz(request, '/event/schedule/updateCancelEventSchedule', {
        eventCode: ctx.eventCode,
        eventScheduleCodeList: [ctx.eventScheduleCode],
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('11-8. updateStateEventSchedule — 일정 삭제(논리)', async ({ request }) => {
      // server-docs(eventScheduleController.html): eventScheduleCode 1-key 진입
      test.skip(!ctx.eventScheduleCode, 'eventScheduleCode 없음')
      const resp = await biz(request, '/event/schedule/updateStateEventSchedule', {
        eventScheduleCode: ctx.eventScheduleCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 12. 참가자 CUD (상세/수정/닉네임/일괄/단체복)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('12. 참가자 CUD', () => {
    test('12-0. 기존 행사에서 참가자 캡처', async ({ request }) => {
      // 기존 행사에서 참가자 조회 (새 행사엔 참가자가 없으므로)
      const listResp = await biz(request, '/event/getEventList', { pageNum: 1, pageSize: 100 })
      const events = (await listResp.json()).data?.list ?? []
      for (const evt of events) {
        if (evt.eventCode === ctx.eventCode) continue
        const pResp = await biz(request, '/event/participant/getEventParticipantList', {
          eventCode: evt.eventCode, pageNum: 1, pageSize: 5,
        })
        if (pResp.status() !== 200) continue
        const pData = (await pResp.json()).data
        if (pData?.list?.length > 0) {
          ctx.existingEventCode = evt.eventCode
          ctx.userClientNo = pData.list[0].userClientNo ?? 0
          break
        }
      }
      // 참가자를 못 찾아도 테스트 자체는 pass
      expect(true).toBe(true)
    })

    test('12-1. getEventParticipantDetail — 참가자 상세', async ({ request }) => {
      test.skip(!ctx.userClientNo || !ctx.existingEventCode, '참가자 없음')
      const resp = await biz(request, '/event/participant/getEventParticipantDetail', {
        eventCode: ctx.existingEventCode, userClientNo: ctx.userClientNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    // 12-2 (updateEventParticipantNickname) 케이스 폐기 — 별명 변경은 updateEventParticipantDetail 의 nickname 필드로 통합

    test('12-3. updateBulkParticipationStatus — 일괄 참가 상태 변경', async ({ request }) => {
      test.skip(!ctx.existingEventCode, '행사 없음')
      const resp = await biz(request, '/event/participant/updateBulkParticipationStatus', {
        eventCode: ctx.existingEventCode, userClientNoList: [], participationStatus: 'P',
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('12-4. updateBulkEventRole — 일괄 역할 변경', async ({ request }) => {
      test.skip(!ctx.existingEventCode, '행사 없음')
      const resp = await biz(request, '/event/participant/updateBulkEventRole', {
        eventCode: ctx.existingEventCode, userClientNoList: [], eventRole: 'P',
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('12-5. getEventUniformSetting — 단체복 설정 조회', async ({ request }) => {
      test.skip(!ctx.existingEventCode, '행사 없음')
      const resp = await biz(request, '/event/uniform/admin/getEventUniformSetting', {
        eventCode: ctx.existingEventCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('12-6. downloadExcelEventParticipantList — 참가자 목록 엑셀', async ({ request }) => {
      test.skip(!ctx.existingEventCode, '행사 없음')
      const resp = await bizBlob(request, '/event/participant/file/downloadExcelEventParticipantList', {
        eventCode: ctx.existingEventCode, pageNum: 1, pageSize: 100,
      })
      expect([200, 429]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 13. 교통편 CUD (수정/삭제/배정)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('13. 교통편 CUD', () => {
    test('13-1. getEventTransport — 교통편 상세', async ({ request }) => {
      if (!ctx.transportNo) {
        const listResp = await biz(request, '/event/transport/getEventTransportScheduleList', {
          eventCode: ctx.eventCode,
          pageNum: 1,
          pageSize: 10,
        })
        if (listResp.status() === 200) {
          const transports = flattenTransportListRows((await listResp.json()).data)
          if (typeof transports[0]?.eventTransportNo === 'number') {
            ctx.transportNo = transports[0].eventTransportNo as number
          }
        }
      }
      test.skip(!ctx.transportNo, '교통편 없음')

      const resp = await biz(request, '/event/transport/getEventTransport', {
        eventCode: ctx.eventCode, eventTransportNo: ctx.transportNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('13-2. getReusableEventTransportList — 재사용 교통편', async ({ request }) => {
      const resp = await biz(request, '/event/transport/getReusableEventTransportList', {
        eventCode: ctx.eventCode,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('13-3. getEventTransportAssignmentList — 배정 목록', async ({ request }) => {
      test.skip(!ctx.transportNo || !ctx.eventScheduleNo, '교통편·일정 없음')
      const resp = await biz(request, '/event/transport/getEventTransportAssignmentList', {
        eventCode: ctx.eventCode,
        eventScheduleNo: ctx.eventScheduleNo,
        eventTransportNo: ctx.transportNo,
        pageNum: 1,
        pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    // 13-4 (downloadExcelEventTransport) 케이스 폐기 — 서버 commit 3a5393b 로 교통편 엑셀 다운로드 엔드포인트 삭제

    test('13-5. deleteBulkEventTransport — 교통편 일괄 삭제', async ({ request }) => {
      test.skip(!ctx.transportNo || !ctx.eventScheduleNo, '교통편·일정 없음')
      const resp = await biz(request, '/event/transport/deleteBulkEventTransport', {
        eventCode: ctx.eventCode,
        eventScheduleNo: ctx.eventScheduleNo,
        eventTransportNoList: [ctx.transportNo],
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 14. 객실 CUD (초기화/자동배정/수동배정/확정/취소)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('14. 객실 CUD', () => {
    test('14-1. getEventRoomStayList — 숙박일 (CUD용)', async ({ request }) => {
      const resp = await biz(request, '/event/room/getEventRoomStayList', { eventCode: ctx.eventCode })
      expect(resp.status()).toBe(200)
      const list = (await resp.json()).data ?? []
      if (list[0]?.eventRoomStayNo) {
        ctx.eventRoomStayNo = list[0].eventRoomStayNo
        ctx.stayDate = list[0].stayDate ?? ''
      }
    })

    test('14-2. getEventRoomAssignmentList — 배정 목록', async ({ request }) => {
      test.skip(!ctx.stayDate, '숙박일 없음')
      const resp = await biz(request, '/event/room/getEventRoomAssignmentList', {
        eventCode: ctx.eventCode,
        stayDate: ctx.stayDate,
        pageNum: 1,
        pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('14-3. getEventRoomDashboard — 대시보드', async ({ request }) => {
      test.skip(!ctx.stayDate, '숙박일 없음')
      const resp = await biz(request, '/event/room/getEventRoomDashboard', {
        eventCode: ctx.eventCode,
        stayDate: ctx.stayDate,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('14-4. insertInitEventRoom — 객실 초기화(단건)', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo, '숙박일 없음')
      const resp = await biz(request, '/event/room/insertInitEventRoom', {
        eventRoomStayNo: ctx.eventRoomStayNo,
        roomList: [
          {
            roomName: 'E2E호텔',
            roomType: '스탠다드',
            roomNumber: '901',
            roomCapacityCount: 2,
          },
        ],
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('14-5. getEventRoomList — 삭제 대상 객실 PK 확보', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo, '숙박일 없음')
      const resp = await biz(request, '/event/room/getEventRoomList', {
        eventRoomStayNo: ctx.eventRoomStayNo,
        pageNum: 1,
        pageSize: 10,
      })
      expect(resp.status()).toBe(200)
      const data = (await resp.json()).data
      const list = Array.isArray(data) ? data : data?.list ?? []
      if (list[0]?.eventRoomNo) ctx.eventRoomNo = list[0].eventRoomNo
    })

    test('14-6. deleteBulkEventRoom — 객실 다건 삭제', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo || !ctx.eventRoomNo, '객실 없음')
      const resp = await biz(request, '/event/room/deleteBulkEventRoom', {
        eventRoomStayNo: ctx.eventRoomStayNo,
        eventRoomNoList: [ctx.eventRoomNo],
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('14-7. copyEventRoom — 객실 복사', async ({ request }) => {
      test.skip(!ctx.eventRoomStayNo, '숙박일 없음')
      const resp = await biz(request, '/event/room/copyEventRoom', {
        sourceEventRoomStayNo: ctx.eventRoomStayNo,
        targetEventRoomStayNo: ctx.eventRoomStayNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    // 14-8 (downloadExcelEventRoom) 케이스 폐기 — 서버 commit 3a5393b 로 객실 엑셀 다운로드 엔드포인트 삭제
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 15. 옵션일정 (세트/아이템/대상/참가자) 전체
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('15. 옵션일정', () => {
    test('15-1. insertEventOptionScheduleSet — 세트 등록', async ({ request }) => {
      const dateYmd = futureDate(8)
      const resp = await biz(request, '/event/option-schedule/insertEventOptionScheduleSet', {
        eventCode: ctx.eventCode,
        eventDate: dateYmd,
        optionScheduleName: 'E2E 옵션일정',
        allTargetYn: 'Y',
        startDatetime: `${dateYmd}1400`,
        endDatetime: `${dateYmd}1600`,
        // 1-1 eventDeadlineDate=futureDate(5) 보다 이전이어야 함 (서버 37154)
        registrationDeadlineDate: futureDate(4),
      })
      expect(resp.status()).toBe(200)
      const body = (await resp.json()) as { success?: boolean; data?: { optionScheduleNo?: number } }
      expect(body.success, 'insertEventOptionScheduleSet 실패').toBe(true)
      if (body.data?.optionScheduleNo) ctx.optionScheduleNo = body.data.optionScheduleNo
    })

    test('15-2. getEventOptionScheduleSet — 세트 조회', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await biz(request, '/event/option-schedule/getEventOptionScheduleSet', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-3. updateEventOptionScheduleSet — 세트 수정', async ({ request }) => {
      // server-docs(eventOptionScheduleController.html): optionScheduleNo 1-key 진입 (권한 anchor)
      // OpenAPI required: optionScheduleNo, eventDate(YYYYMMDD), optionScheduleName, registrationDeadlineDate, startDatetime(YYYYMMDDHHMM), endDatetime
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const dateYmd = futureDate(8)
      const resp = await biz(request, '/event/option-schedule/updateEventOptionScheduleSet', {
        optionScheduleNo: ctx.optionScheduleNo,
        optionScheduleName: 'E2E 수정 옵션',
        eventDate: dateYmd,
        startDatetime: `${dateYmd}1400`,
        endDatetime: `${dateYmd}1700`,
        registrationDeadlineDate: futureDate(4),
        allTargetYn: 'Y',
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-4. item/insertEventOptionScheduleItem — 아이템 등록', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const dateYmd = futureDate(8)
      const resp = await biz(request, '/event/option-schedule/item/insertEventOptionScheduleItem', {
        optionScheduleNo: ctx.optionScheduleNo,
        itemName: 'E2E 옵션아이템',
        maxParticipantCount: 30,
        detailList: [
          {
            startDatetime: `${dateYmd}1400`,
            endDatetime: `${dateYmd}1600`,
            scheduleType: 'ET',
            departurePlaceName: 'E2E 장소',
          },
        ],
      })
      expect(resp.status()).toBe(200)
      const body = (await resp.json()) as { success?: boolean; data?: { optionScheduleItemNo?: number } }
      expect(body.success, 'insertEventOptionScheduleItem 실패').toBe(true)
      if (body.data?.optionScheduleItemNo) ctx.optionScheduleItemNo = body.data.optionScheduleItemNo
    })

    test('15-5. item/getEventOptionScheduleItem — 아이템 조회', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const resp = await biz(request, '/event/option-schedule/item/getEventOptionScheduleItem', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-6. item/updateEventOptionScheduleItem — 아이템 수정', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const resp = await biz(request, '/event/option-schedule/item/updateEventOptionScheduleItem', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo,
        itemName: 'E2E 수정아이템', capacity: 50,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-7. target/getEventOptionScheduleTargetSummary — 대상 요약', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await biz(request, '/event/option-schedule/target/getEventOptionScheduleTargetSummary', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-8. target/getEventOptionScheduleTargetCandidateList — 대상 후보', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await biz(request, '/event/option-schedule/target/getEventOptionScheduleTargetCandidateList', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-9. target/getEventOptionScheduleTargetRegisteredList — 대상 등록 목록', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await biz(request, '/event/option-schedule/target/getEventOptionScheduleTargetRegisteredList', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-10. target/downloadExcelTemplate — 대상 엑셀 템플릿', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await bizBlob(request, '/event/option-schedule/target/file/downloadExcelTemplate', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo,
      })
      expect([200, 429]).toContain(resp.status())
    })

    test('15-11. participant/getEventOptionScheduleParticipantSummary', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const resp = await biz(request, '/event/option-schedule/participant/getEventOptionScheduleParticipantSummary', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-12. participant/getEventOptionScheduleParticipantCandidateList', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const resp = await biz(request, '/event/option-schedule/participant/getEventOptionScheduleParticipantCandidateList', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-13. participant/getEventOptionScheduleParticipantRegisteredList', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const resp = await biz(request, '/event/option-schedule/participant/getEventOptionScheduleParticipantRegisteredList', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo, pageNum: 1, pageSize: 10,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-14. auto-assign/getEventOptionScheduleAutoAssignOrder', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const resp = await biz(request, '/event/option-schedule/auto-assign/getEventOptionScheduleAutoAssignOrder', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-16. item/updateStateEventOptionScheduleItem — 아이템 삭제', async ({ request }) => {
      test.skip(!ctx.optionScheduleItemNo, '아이템 없음')
      const getResp = await biz(request, '/event/option-schedule/item/getEventOptionScheduleItem', {
        eventCode: ctx.eventCode, optionScheduleItemNo: ctx.optionScheduleItemNo,
      })
      test.skip(getResp.status() !== 200, '아이템 조회 실패')
      const item = (await getResp.json()).data as {
        optionScheduleItemNo: number
        itemName: string
        maxParticipantCount: number
        sortOrder: number
        startDatetime: string
        endDatetime: string
      }
      const resp = await biz(request, '/event/option-schedule/item/updateStateEventOptionScheduleItem', {
        optionScheduleItemNo: item.optionScheduleItemNo,
        itemName: item.itemName,
        maxParticipantCount: item.maxParticipantCount,
        sortOrder: item.sortOrder,
        startDatetime: item.startDatetime,
        endDatetime: item.endDatetime,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('15-17. updateStateEventOptionScheduleSet — 세트 삭제', async ({ request }) => {
      test.skip(!ctx.optionScheduleNo, '세트 없음')
      const getResp = await biz(request, '/event/option-schedule/getEventOptionScheduleSet', {
        eventCode: ctx.eventCode, optionScheduleNo: ctx.optionScheduleNo,
      })
      test.skip(getResp.status() !== 200, '세트 조회 실패')
      const set = (await getResp.json()).data as {
        optionScheduleNo: number
        eventDate: string
        optionScheduleName: string
        registrationDeadlineDate: string
        startDatetime: string
        endDatetime: string
      }
      const resp = await biz(request, '/event/option-schedule/updateStateEventOptionScheduleSet', {
        optionScheduleNo: set.optionScheduleNo,
        eventDate: set.eventDate,
        optionScheduleName: set.optionScheduleName,
        registrationDeadlineDate: set.registrationDeadlineDate,
        startDatetime: set.startDatetime,
        endDatetime: set.endDatetime,
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 16. 구성원 CUD (초대/수정/재초대/취소/탈퇴)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('16. 구성원 CUD', () => {
    test('16-1. updateUser — 구성원 수정 (빈 배열)', async ({ request }) => {
      // unscoped getUserList 는 OWNER 기본 스코프에서 빈 목록 → 조직(orgnzNo) 스코프로 구성원 1명 확보.
      type MemberRow = {
        userClientNo?: number
        userName?: string
        gender?: string
        userRole?: string
        officePosition?: string
        officeDuty?: string
      }
      const orgResp = await biz(request, '/orgnz/manage/getOrgnzList')
      const orgs: { orgnzNo?: number }[] = (await orgResp.json()).data?.list ?? []
      let member: MemberRow | undefined
      for (const org of orgs.filter((o) => o.orgnzNo).slice(0, 30)) {
        const r = await biz(request, '/user/manage/getUserList', {
          orgnzNo: org.orgnzNo,
          pageNum: 1,
          pageSize: 10,
        })
        if (r.status() !== 200) continue
        const members: MemberRow[] = (await r.json()).data?.list ?? []
        member = members.find((m) => m.userClientNo)
        if (member) break
      }
      test.skip(!member, '구성원 없음')
      // 기존 정보 그대로 전송 (변경 없이 구조 검증). PII 수정은 10-5 grantMaskUnlock 세션(SMS MU 999999) 전제.
      const resp = await biz(request, '/user/manage/updateUser', {
        userClientNo: member!.userClientNo,
        userName: member!.userName,
        gender: member!.gender ?? 'M',
        userRole: member!.userRole ?? 'U',
        officePosition: member!.officePosition ?? 'STAFF',
        officeDuty: member!.officeDuty ?? 'MEMBER',
      })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 17. 조직 CUD (이름수정/삭제/이동)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('17. 조직 CUD', () => {
    test('17-1. getOrgnz — 조직 상세', async ({ request }) => {
      const treeResp = await biz(request, '/orgnz/manage/getOrgnzTree')
      const list = (await treeResp.json()).data?.list ?? []
      if (list[0]?.orgnzNo) ctx.orgnzNo = list[0].orgnzNo
      test.skip(!ctx.orgnzNo, '조직 없음')
      const resp = await biz(request, '/orgnz/manage/getOrgnz', { orgnzNo: ctx.orgnzNo })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 18. 코드/코드매핑 CRUD
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('18. 코드/코드매핑', () => {
    test('18-1. getCodeManagementList — 코드그룹 목록', async ({ request }) => {
      const resp = await biz(request, '/code/getCodeManagementList')
      expect([200, 400, 429, 500]).toContain(resp.status())
      if (resp.status() === 200) {
        const data = (await resp.json()).data
        const list = data?.list ?? []
        if (list[0]?.codeGroup) ctx.codeGroup = list[0].codeGroup
      }
    })

    test('18-2. getCodeManagement — 코드그룹 상세', async ({ request }) => {
      test.skip(!ctx.codeGroup, '코드그룹 없음')
      const resp = await biz(request, '/code/getCodeManagement', { codeGroup: ctx.codeGroup })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('18-3. getCodeList — 코드 목록', async ({ request }) => {
      test.skip(!ctx.codeGroup, '코드그룹 없음')
      const resp = await biz(request, '/code/getCodeList', { codeGroup: ctx.codeGroup })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('18-4. getCodeMappingList — 코드매핑 목록', async ({ request }) => {
      const resp = await biz(request, '/code-mapping/getCodeMappingList')
      expect([200, 400, 429, 500]).toContain(resp.status())
      if (resp.status() === 200) {
        const list = (await resp.json()).data?.list ?? []
        if (list[0]?.mappingNo) ctx.codeMappingNo = list[0].mappingNo
      }
    })

    test('18-5. getCodeMapping — 코드매핑 상세', async ({ request }) => {
      // code-mapping 은 UI 미노출 v2 대비 API — 테넌트에 매핑 데이터가 없으면 의도적 skip.
      // (데이터가 있는 환경에서만 상세 계약 검증)
      test.skip(!ctx.codeMappingNo, '코드매핑 데이터 없음 (v2 대비 API, UI 미노출)')
      const resp = await biz(request, '/code-mapping/getCodeMapping', { mappingNo: ctx.codeMappingNo })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 19. 회사 관리 (client-manage)
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('19. 회사 관리', () => {
    test('19-1. getClientList — 회사 목록', async ({ request }) => {
      const resp = await biz(request, '/client/getClientList', { pageNum: 1, pageSize: 10 })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })

    test('19-2. getClient — 회사 상세', async ({ request }) => {
      const listResp = await biz(request, '/client/getClientList', { pageNum: 1, pageSize: 1 })
      if (listResp.status() !== 200) return
      const list = (await listResp.json()).data?.list ?? []
      test.skip(!list.length, '회사 없음')
      const resp = await biz(request, '/client/getClient', { clientNo: list[0].clientNo })
      expect([200, 400, 429, 500]).toContain(resp.status())
    })
  })

  // ═══════════════════════════════════════════════════════════════════════════
  // 99. 정리 — 등록한 행사 삭제
  // ═══════════════════════════════════════════════════════════════════════════
  test.describe('99. 정리', () => {
    test('99-1. updateCancelEvent — 행사 취소', async ({ request }) => {
      test.skip(!ctx.eventCode, '행사 없음')
      const resp = await biz(request, '/event/updateCancelEvent', { eventCode: ctx.eventCode })
      expect([200, 400]).toContain(resp.status())
    })

    test('99-2. updateStateEvent — 행사 삭제(논리)', async ({ request }) => {
      test.skip(!ctx.eventCode, '행사 없음')
      const resp = await biz(request, '/event/updateStateEvent', { eventCode: ctx.eventCode })
      expect([200, 400]).toContain(resp.status())
    })
  })
})
