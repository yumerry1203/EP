/**
 * 구성원 일괄 초대 — API·UI E2E (server-docs UploadPayloadResponse / targetClientNo 정책)
 *
 * server-docs (`userFileController.html`):
 * - downloadInviteTemplate / uploadBulkInvite: targetClientNo optional, OWNER만 cross-client
 * - upload 응답: UploadPayloadResponse (success, totalCount, successCount, failCount, failRowList, redisKey?, failListExpireAt?)
 * - failRowList[]: sheetName, rowNumber, columnName, inputValue?, failReason, errorCode
 *
 * OpenAPI: components.schemas.UploadPayloadResponse · UploadFailRow
 *
 * 실행: pnpm -F webAdmin e2e e2e/user-bulk-invite-api.spec.ts
 */
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './fixtures/continueAfterLogin'
import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'

const describeIfServer = hasE2ePassword() ? test.describe : test.describe.skip

const ctx = {
  accessToken: '',
  apiBaseUrl: '',
  /** getOrgnzList 첫 행 — OWNER cross-client 검증용 */
  orgnzNo: 0,
  clientNo: 0,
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

/** OpenAPI UploadPayloadResponse + server-docs failRowList 항목 */
const assertUploadPayloadResponse = (data: Record<string, unknown>) => {
  expect(data).toHaveProperty('success')
  expect(typeof data.success).toBe('boolean')
  expect(data).toHaveProperty('totalCount')
  expect(typeof data.totalCount).toBe('number')
  expect(data).toHaveProperty('successCount')
  expect(typeof data.successCount).toBe('number')
  expect(data).toHaveProperty('failCount')
  expect(typeof data.failCount).toBe('number')
  expect(data).toHaveProperty('failRowList')
  expect(Array.isArray(data.failRowList)).toBe(true)

  const failRows = data.failRowList as Record<string, unknown>[]
  if (failRows.length > 0) {
    const row = failRows[0]
    expect(row).toHaveProperty('sheetName')
    expect(row).toHaveProperty('rowNumber')
    expect(row).toHaveProperty('columnName')
    expect(row).toHaveProperty('failReason')
    if (row.inputValue != null) expect(typeof row.inputValue).toBe('string')
    if (row.errorCode != null) expect(typeof row.errorCode).toBe('number')
  }

  if ((data.failCount as number) > 0) {
    expect(data.redisKey == null || typeof data.redisKey === 'string').toBe(true)
  }
}

const captureLogin = async (browser: import('@playwright/test').Browser, email: string) => {
  ctx.accessToken = ''
  ctx.apiBaseUrl = ''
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
  await page.getByLabel(/이메일/i).fill(email)
  await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
  await submitPasswordLoginAndContinue(page, 'event-list', {
    email,
    password: e2eCredentials.password,
  })
  await page.waitForResponse(
    (resp) => resp.url().includes('/event/getEventList'),
    { timeout: 20_000 },
  ).catch(() => null)
  await page.close()
  expect(ctx.accessToken).not.toBe('')
  expect(ctx.apiBaseUrl).not.toBe('')
}

describeIfServer('구성원 일괄 초대 API (UploadPayloadResponse · targetClientNo)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(() => {
    if (test.info().title !== '0. OWNER 로그인 → AT 캡처' && !ctx.accessToken) {
      test.skip(true, 'AT 미발급')
    }
  })

  test('0. OWNER 로그인 → AT 캡처', async ({ browser }) => {
    test.setTimeout(90_000)
    const ownerEmail = e2eCredentials.adminEmail
    test.skip(!ownerEmail, 'E2E_ADMIN_EMAIL / E2E_EMAIL_OWNER01 미설정')
    await captureLogin(browser, ownerEmail)
  })

  test('1. getOrgnzList → clientNo 확보', async ({ request }) => {
    const resp = await biz(request, '/orgnz/manage/getOrgnzList', { pageNum: 1, pageSize: 20 })
    expect(resp.status()).toBe(200)
    const list = ((await resp.json()).data?.list ?? []) as Array<{
      orgnzNo?: number
      clientNo?: number
    }>
    test.skip(list.length === 0, '조직 목록 없음')
    const first = list.find((r) => r.orgnzNo != null && r.clientNo != null) ?? list[0]
    ctx.orgnzNo = first.orgnzNo ?? 0
    ctx.clientNo = first.clientNo ?? 0
    expect(ctx.orgnzNo).toBeGreaterThan(0)
    expect(ctx.clientNo).toBeGreaterThan(0)
  })

  test('2. downloadInviteTemplate — targetClientNo 포함 시 xlsx 수신', async ({ request }) => {
    test.skip(!ctx.clientNo, 'clientNo 없음')

    const withTarget = await biz(request, '/user/file/downloadInviteTemplate', {
      targetClientNo: ctx.clientNo,
    })
    expect([200, 429]).toContain(withTarget.status())
    if (withTarget.status() !== 200) return

    const ct = withTarget.headers()['content-type'] ?? ''
    expect(
      ct.includes('spreadsheet') || ct.includes('octet-stream') || ct.includes('excel'),
    ).toBe(true)
    const body = await withTarget.body()
    expect(body.length).toBeGreaterThan(100)
  })

  test('3. uploadBulkInvite — targetClientNo + 양식 업로드 → UploadPayloadResponse 정합', async ({
    request,
  }) => {
    test.skip(!ctx.clientNo, 'clientNo 없음')

    const tmplResp = await biz(request, '/user/file/downloadInviteTemplate', {
      targetClientNo: ctx.clientNo,
    })
    if (tmplResp.status() === 429) return
    expect(tmplResp.status()).toBe(200)
    const fileBuffer = Buffer.from(await tmplResp.body())

    const uploadResp = await bizFormData(
      request,
      '/user/file/uploadBulkInvite',
      fileBuffer,
      'bulk_invite_e2e.xlsx',
      { targetClientNo: String(ctx.clientNo) },
    )
    expect([200, 429]).toContain(uploadResp.status())
    if (uploadResp.status() !== 200) return

    const json = await uploadResp.json()
    expect(json.code).toBe(1)
    const data = json.data as Record<string, unknown>
    expect(data).toBeTruthy()
    assertUploadPayloadResponse(data)

    expect(data.totalCount).toBe(
      (data.successCount as number) + (data.failCount as number),
    )
  })

  test('4. UI — 조직 상세(clientNo)에서 양식 다운로드 시 targetClientNo 전송 (OWNER)', async ({
    page,
  }) => {
    test.skip(!ctx.orgnzNo || !ctx.clientNo, 'orgnzNo/clientNo 없음')
    test.setTimeout(90_000)

    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })

    let downloadBody: Record<string, unknown> | null = null
    page.on('request', (req) => {
      if (
        req.method() === 'POST' &&
        req.url().includes('/user/file/downloadInviteTemplate')
      ) {
        try {
          downloadBody = req.postDataJSON() as Record<string, unknown>
        } catch {
          downloadBody = null
        }
      }
    })

    await page.goto(
      `/company/group/detail?orgnzNo=${ctx.orgnzNo}&clientNo=${ctx.clientNo}`,
    )
    await page.getByRole('button', { name: '구성원 초대' }).click({ timeout: 15_000 })
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('tab', { name: '일괄초대' }).click()

    const downloadPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/user/file/downloadInviteTemplate') && resp.status() === 200,
      { timeout: 20_000 },
    )
    await dialog.getByRole('button', { name: '양식 다운로드' }).click()
    await downloadPromise

    expect(downloadBody).not.toBeNull()
    expect((downloadBody as unknown as Record<string, unknown>).targetClientNo).toBe(
      ctx.clientNo,
    )
  })

  test('5. UI — targetClientNo + 양식 파일 업로드 → 36017 아님 · 결과 팝업', async ({
    page,
  }) => {
    test.skip(!ctx.orgnzNo || !ctx.clientNo, 'orgnzNo/clientNo 없음')
    test.setTimeout(120_000)

    let downloadBody: Record<string, unknown> | null = null
    page.on('request', (req) => {
      if (
        req.method() === 'POST' &&
        req.url().includes('/user/file/downloadInviteTemplate')
      ) {
        try {
          downloadBody = req.postDataJSON() as Record<string, unknown>
        } catch {
          downloadBody = null
        }
      }
    })

    await page.goto('/')
    await page.getByLabel(/이메일/i).fill(e2eCredentials.adminEmail)
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(e2eCredentials.password)
    await submitPasswordLoginAndContinue(page, 'event-list', {
      email: e2eCredentials.adminEmail,
      password: e2eCredentials.password,
    })

    await page.goto(
      `/company/group/detail?orgnzNo=${ctx.orgnzNo}&clientNo=${ctx.clientNo}`,
    )
    await page.getByRole('button', { name: '구성원 초대' }).click({ timeout: 15_000 })
    const dialog = page.getByRole('dialog', { name: '구성원 초대' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('tab', { name: '일괄초대' }).click()

    const xlsxPath = join(tmpdir(), `bulk_invite_ui_${Date.now()}.xlsx`)
    const downloadPromise = page.waitForEvent('download', { timeout: 20_000 })
    await dialog.getByRole('button', { name: '양식 다운로드' }).click()
    const download = await downloadPromise
    await download.saveAs(xlsxPath)
    expect(downloadBody).not.toBeNull()
    expect((downloadBody as unknown as Record<string, unknown>).targetClientNo).toBe(
      ctx.clientNo,
    )

    await dialog.locator('input[type="file"]').setInputFiles(xlsxPath)

    const uploadPromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/user/file/uploadBulkInvite') && resp.status() === 200,
      { timeout: 30_000 },
    )
    await page.getByRole('button', { name: '초대' }).click()
    const uploadResp = await uploadPromise
    const json = (await uploadResp.json()) as {
      code: number
      message?: string
      data?: Record<string, unknown>
    }

    expect(json.code, `업로드 실패: ${json.message ?? ''}`).toBe(1)
    expect(json.code).not.toBe(36017)
    expect(json.data).toBeTruthy()
    assertUploadPayloadResponse(json.data!)
    expect(json.data!.totalCount).toBeGreaterThan(0)

    await expect(page.getByRole('dialog', { name: '구성원 일괄 초대 결과' })).toBeVisible({
      timeout: 10_000,
    })
  })
})
