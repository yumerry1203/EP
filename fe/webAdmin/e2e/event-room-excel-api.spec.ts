/**
 * 객실 엑셀 등록 API — UploadPayloadResponse 정합성 (server-docs / OpenAPI)
 *
 * - downloadExcelEventRoomTemplate → Blob
 * - uploadExcelEventRoom → UploadPayloadResponse (failRowList, redisKey)
 *
 * UI `RoomInfoRegisterModal` 은 failCount>0 시 `BulkUploadResultPopup` + 실패 내역 다운로드.
 *
 * 실행: pnpm -F webAdmin e2e e2e/event-room-excel-api.spec.ts
 */
import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const ctx = {
  accessToken: '',
  apiBaseUrl: '',
  eventCode: '',
  eventRoomStayNo: 0,
}

const biz = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  body: Record<string, unknown> = {},
) =>
  request.post(`${ctx.apiBaseUrl}/web/v1${ep}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ctx.accessToken}` },
    data: body,
  })

const bizFormData = async (
  request: import('@playwright/test').APIRequestContext,
  ep: string,
  fileBuffer: Buffer,
  fileName: string,
  extraFields: Record<string, string> = {},
) => {
  const multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {
    file: {
      name: fileName,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: fileBuffer,
    },
    ...extraFields,
  }
  return request.post(`${ctx.apiBaseUrl}/web/v1${ep}`, {
    headers: { Authorization: `Bearer ${ctx.accessToken}` },
    multipart,
  })
}

const assertUploadPayloadResponse = (data: Record<string, unknown>) => {
  expect(data).toHaveProperty('success')
  expect(data).toHaveProperty('totalCount')
  expect(data).toHaveProperty('successCount')
  expect(data).toHaveProperty('failCount')
  expect(Array.isArray(data.failRowList)).toBe(true)
}

describeIfServer('객실 엑셀 등록 API (UploadPayloadResponse)', () => {
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage()
    page.on('request', (req) => {
      const auth = req.headers()['authorization']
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
    await page.close()
    expect(ctx.accessToken).not.toBe('')
    expect(ctx.apiBaseUrl).not.toBe('')
  })

  test('양식 다운로드 + stay 조회 후 업로드 응답 스키마 검증', async ({ request }) => {
    const listResp = await biz(request, '/event/getEventList', { pageNum: 1, pageSize: 20 })
    expect(listResp.ok()).toBeTruthy()
    const listJson = (await listResp.json()) as {
      data?: { list?: Array<{ eventCode?: string }> }
    }
    const events = listJson.data?.list ?? []
    if (events.length === 0) {
      test.info().annotations.push({ type: 'note', description: '행사 없음 — 스킵' })
      return
    }
    ctx.eventCode = events[0].eventCode ?? ''
    if (!ctx.eventCode) return

    const stayResp = await biz(request, '/event/room/getEventRoomStayList', {
      eventCode: ctx.eventCode,
    })
    expect(stayResp.ok()).toBeTruthy()
    const stayJson = (await stayResp.json()) as {
      data?: { list?: Array<{ eventRoomStayNo?: number }> }
    }
    const stays = stayJson.data?.list ?? []
    if (stays.length === 0) {
      test.info().annotations.push({ type: 'note', description: '숙박 stay 없음 — 스킵' })
      return
    }
    ctx.eventRoomStayNo = stays[0].eventRoomStayNo ?? 0
    if (!ctx.eventRoomStayNo) return

    const templateResp = await biz(request, '/event/room/downloadExcelEventRoomTemplate', {})
    expect(templateResp.ok()).toBeTruthy()
    const templateBuffer = Buffer.from(await templateResp.body())

    const uploadResp = await bizFormData(
      request,
      '/event/room/uploadExcelEventRoom',
      templateBuffer,
      '객실등록_양식.xlsx',
      { eventRoomStayNo: String(ctx.eventRoomStayNo) },
    )
    expect(uploadResp.ok()).toBeTruthy()
    const uploadJson = (await uploadResp.json()) as { data?: Record<string, unknown> }
    assertUploadPayloadResponse(uploadJson.data ?? {})

    const failRows = (uploadJson.data?.failRowList ?? []) as Record<string, unknown>[]
    if (failRows.length > 0) {
      expect(failRows[0]).toHaveProperty('failReason')
      if (uploadJson.data?.failCount as number > 0) {
        expect(
          uploadJson.data?.redisKey == null || typeof uploadJson.data?.redisKey === 'string',
        ).toBe(true)
      }
    }
  })
})
