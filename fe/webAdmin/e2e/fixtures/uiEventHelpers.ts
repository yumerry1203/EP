/**
 * UI E2E 공용 헬퍼 — 실제 화면으로 행사 생성(컨텍스트 마련) + 날짜/시간/장소 위젯 조작.
 * 도메인별 ui-event-*.spec / ui-lifecycle.spec 등 변이 플로우 테스트가 공유한다.
 */
import { expect, type Locator, type Page } from '@playwright/test'

import { submitPasswordLoginAndContinue } from './continueAfterLogin'
import { e2eCredentials } from './e2eCredentials'

const WEEKDAY_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const

/** `auth-storage` persist 완료 — 신규 탭·하드 reload 직후 `getAuthStateSync` 가 인증을 읽을 수 있게 한다. */
export const waitForAuthPersist = async (page: Page): Promise<void> => {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const raw = localStorage.getItem('auth-storage')
          if (!raw) return false
          const s = JSON.parse(raw)?.state
          return s?.isAuthenticated === true && !!s?.currentClient?.clientNo
        }),
      { timeout: 15_000 }
    )
    .toBe(true)
}

/**
 * 행사 서브 라우트 진입 후 `getEvent` hydrate·SelectEvent 헤더 안정화 대기.
 * URL search `eventCode` 기준 — store·헤더 버튼이 연속 re-render 되며 Playwright click detach 를 유발한다.
 */
export const gotoEventRouteAndWait = async (
  page: Page,
  path: string,
  eventCode: string,
  extraSearch?: Record<string, string>
): Promise<void> => {
  const params = new URLSearchParams({ eventCode, ...extraSearch })
  const detailDone = page.waitForResponse(
    (r) => r.url().includes('/event/getEvent') && r.request().method() === 'POST',
    { timeout: 25_000 }
  )
  await page.goto(`${path}?${params.toString()}`)
  await detailDone
  await expect(page.getByText('행사 정보를 불러오는 중…')).toHaveCount(0, { timeout: 15_000 })
}

/**
 * AlertProvider(role=alertdialog) 버튼을 결정적으로 처리.
 * confirm→success 처럼 alertdialog 가 연속으로 뜰 때 같은 role 로케이터가 계속 매칭되어
 * not.toBeVisible 이 풀리지 않는 문제 → hasText 로 해당 다이얼로그만 스코프한다.
 */
export const clickAlert = async (page: Page, btnName = '확인', hasText?: string | RegExp) => {
  const alertDlg = hasText
    ? page.getByRole('alertdialog').filter({ hasText })
    : page.getByRole('alertdialog')
  await expect(alertDlg).toBeVisible({ timeout: 10_000 })
  await alertDlg.getByRole('button', { name: btnName, exact: true }).click()
  await expect(alertDlg).not.toBeVisible({ timeout: 10_000 })
}

/**
 * 관리자 로그인 + teardown/조회용 AT·apiBaseUrl 캡처 (전체 행사 조회 착지까지).
 * apiBaseUrl 은 **실제 백엔드 origin**(브라우저가 호출한 `/web/v1/` 요청 URL)에서 잡는다.
 * `location.origin`(dev 서버 localhost) 은 백엔드와 다를 수 있어 teardown/REST 호출이 404 된다.
 *
 * **반환 시점 보장**: 세션이 `auth-storage`(isAuthenticated·currentClient)까지 localStorage 에 persist 완료된 상태.
 * 라우터 가드(`getAuthStateSync`)는 이 스냅샷을 **동기**로 읽으므로, persist 가 끝나기 전에 후속 `page.goto`
 * (하드 reload)를 하면 미인증으로 판정돼 로그인으로 바운스한다. AT(`auth-access-token`)는 먼저 기록되어
 * AT 존재만으로는 부족 → 아래 조건 폴링으로 persist 완료를 보장(임의 sleep 대신 실제 상태 대기).
 */
export const loginAdminAndCapture = async (
  page: Page,
  credentials?: { email: string; password: string }
): Promise<{ accessToken: string; apiBaseUrl: string }> => {
  const email = credentials?.email ?? e2eCredentials.adminEmail
  const password = credentials?.password ?? e2eCredentials.password
  let apiOrigin = ''
  page.on('request', (req) => {
    if (apiOrigin) return
    const m = req.url().match(/^(https?:\/\/[^/]+)\/web\/v\d+\//)
    if (m) apiOrigin = m[1]
  })
  await page.goto('/')
  await page.getByLabel(/이메일/i).fill(email)
  await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill(password)
  await submitPasswordLoginAndContinue(page, 'event-list', { email, password })
  await waitForAuthPersist(page)
  const accessToken = (await page.evaluate(() => localStorage.getItem('auth-access-token'))) ?? ''
  const apiBaseUrl = `${apiOrigin || new URL(page.url()).origin}/web/v1`
  return { accessToken, apiBaseUrl }
}

/**
 * 변이 제출 공용 — `submit`(버튼 클릭 + 필요 시 confirm) 실행 후 해당 POST 응답을 200·success:true 로 검증.
 * 모든 도메인 spec 의 waitForResponse + status + body.success 중복 패턴을 흡수한다.
 */
export const submitAndExpectSuccess = async (
  page: Page,
  urlFragment: string,
  submit: () => Promise<void>,
  failMsg: string
): Promise<void> => {
  const respPromise = page.waitForResponse(
    (r) => r.url().includes(urlFragment) && r.request().method() === 'POST',
    { timeout: 30_000 }
  )
  await submit()
  const resp = await respPromise
  expect(resp.status()).toBe(200)
  const body = (await resp.json()) as { success?: boolean; message?: string }
  expect(body.success, `${failMsg}: ${body.message}`).toBe(true)
}

/** 일정 목록 첫 날짜 아코디언 펼치기 (접힘 상태 → 추가 버튼 노출) */
export const expandFirstScheduleDay = async (page: Page, eventCode: string) => {
  await page.goto(`/event/schedule/list?eventCode=${eventCode}`)
  // 임의 지연 대신 첫 날짜 아코디언 행이 렌더될 때까지 결정적으로 대기
  const firstDay = page.getByText(/\d+월 \d+일/).first()
  await firstDay.waitFor({ state: 'visible', timeout: 15_000 })
  await firstDay.click()
}

/**
 * 이동(MV) 유형 일정 1건을 UI 로 생성. 교통수단(이동 일정 한정) 시드·일정 CRUD 공용.
 * 출발/도착지는 구글 지도 검색 자동완성 선택으로 좌표를 resolve 한다.
 */
export const createMoveScheduleViaUI = async (
  page: Page,
  eventCode: string,
  title = 'E2E 일정'
): Promise<void> => {
  await expandFirstScheduleDay(page, eventCode)
  await page.getByRole('button', { name: '일정 추가' }).first().click()

  const dlg = page.getByRole('dialog').filter({ hasText: '일정 추가' })
  await expect(dlg).toBeVisible({ timeout: 10_000 })

  await dlg.getByPlaceholder(/일정 제목/).fill(title)

  // 시간 4 SelectBox(combobox): 09시·00분 ~ 12시·00분
  const combos = dlg.getByRole('combobox')
  const pickOption = async (idx: number, label: string) => {
    const combo = combos.nth(idx)
    await combo.click()
    const option = page.getByRole('option', { name: label, exact: true }).first()
    await expect(option).toBeVisible({ timeout: 8_000 })
    await option.click()
    await expect(option)
      .toBeHidden({ timeout: 5_000 })
      .catch(() => {})
  }
  await pickOption(0, '09시')
  await pickOption(1, '00분')
  await pickOption(2, '12시')
  await pickOption(3, '00분')

  // 유형: 이동(MV) — 교통수단은 "이동" 유형 일정에만 등록 가능
  await dlg.getByRole('button', { name: '이동', exact: true }).click()

  // 출발지/도착지: 구글 지도 검색 → 자동완성 선택(좌표 resolve → 폼 값 커밋)
  const pickGooglePlace = async (group: Locator, placeholder: string, query: string) => {
    await group.getByPlaceholder(placeholder).fill(query)
    const item = group.locator('[cmdk-item]').first()
    await expect(item).toBeVisible({ timeout: 12_000 })
    await item.click()
    await expect(item)
      .toBeHidden({ timeout: 8_000 })
      .catch(() => {})
  }

  const depGroup = dlg.getByRole('group', { name: '출발지' })
  await pickGooglePlace(depGroup, '출발지를 검색해 주세요.', '서울역')
  const arrGroup = dlg.getByRole('group', { name: '도착지' })
  await pickGooglePlace(arrGroup, '도착지를 검색해 주세요.', '부산역')

  const registerBtn = dlg.getByRole('button', { name: '등록', exact: true })
  await expect(registerBtn).toBeEnabled({ timeout: 15_000 })

  await submitAndExpectSuccess(
    page,
    '/event/schedule/insertEventSchedule',
    async () => {
      await registerBtn.scrollIntoViewIfNeeded()
      await registerBtn.click()
    },
    '일정 생성 실패'
  )

  await clickAlert(page)
  await expect(dlg).not.toBeVisible({ timeout: 10_000 })
  await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 })
}

export const addDays = (base: Date, days: number): Date => {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return d
}

export const koreanDayAriaLabel = (date: Date): RegExp => {
  const label = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAY_KO[date.getDay()]}`
  return new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
}

/** 행사 등록 모달의 날짜 범위 선택 */
const pickEventDateRange = async (page: Page, dialog: Locator, fromOffset = 7, toOffset = 9) => {
  const from = addDays(new Date(), fromOffset)
  const to = addDays(new Date(), toOffset)
  await dialog.getByRole('button', { name: '날짜 범위 선택' }).click()
  const monthGrid = page.getByRole('grid', {
    name: new RegExp(`${from.getMonth() + 1}월 ${from.getFullYear()}`),
  })
  await expect(monthGrid).toBeVisible({ timeout: 10_000 })
  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(from) }).click()
  await monthGrid.getByRole('button', { name: koreanDayAriaLabel(to) }).click()
  const calDialog = page.getByRole('dialog').filter({ has: monthGrid })
  const confirmBtn = calDialog.getByRole('button', { name: /~\s*.*선택$/ })
  await expect(confirmBtn).toBeEnabled({ timeout: 5_000 })
  await confirmBtn.click({ timeout: 10_000 })
  await expect(monthGrid).not.toBeVisible({ timeout: 5_000 })
}

/**
 * 전체 행사 조회 화면(로그인 완료 상태)에서 행사 1건을 UI 로 생성.
 * 반환: 생성된 eventCode (teardown 에서 updateStateEvent 로 삭제용).
 * 행사 기간 = +7~+9, 마감일 = +5.
 */
export const createEventViaUI = async (
  page: Page,
  opts: { collectUniform?: boolean; fromOffset?: number; toOffset?: number } = {}
): Promise<{ eventCode: string; title: string }> => {
  await expect(page.getByRole('heading', { name: '전체 행사 조회' })).toBeVisible({
    timeout: 20_000,
  })
  await page.getByRole('button', { name: '행사 등록' }).click()
  const dialog = page.getByRole('dialog').filter({ hasText: '행사 정보 등록' })
  await expect(dialog).toBeVisible()

  await pickEventDateRange(page, dialog, opts.fromOffset ?? 7, opts.toOffset ?? 9)

  const title = `E2E_UIFLOW_${Date.now()}`
  await dialog.getByPlaceholder(/행사 제목/).fill(title)

  // 마감일(필수) = +5, DatePicker applyOnSelect=false → 날짜 클릭 후 「YYYY.MM.DD 선택」 커밋
  const deadline = addDays(new Date(), 5)
  await dialog.getByRole('button', { name: 'YYYY.MM.DD' }).first().click()
  const dlGrid = page.getByRole('grid', {
    name: new RegExp(`${deadline.getMonth() + 1}월 ${deadline.getFullYear()}`),
  })
  await expect(dlGrid).toBeVisible({ timeout: 10_000 })
  await dlGrid.getByRole('button', { name: koreanDayAriaLabel(deadline) }).click()
  await page.getByRole('button', { name: /^\d{4}\.\d{2}\.\d{2} 선택$/ }).click()
  await dlGrid.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => {})

  // 위치 — Google Places
  await dialog.getByPlaceholder('행사 위치를 검색해 주세요.').fill('서울특별시청')
  const suggestion = dialog.locator('[cmdk-item]').first()
  await expect(suggestion).toBeVisible({ timeout: 20_000 })
  await suggestion.click()
  await expect(dialog.locator('iframe')).toBeVisible({ timeout: 25_000 })

  await dialog.getByPlaceholder('담당자명 입력').fill('E2E담당')
  await dialog.getByPlaceholder('담당자 연락처 입력').fill('010-1234-5678')
  await dialog.getByPlaceholder('담당자 연락처 입력').press('Tab')

  const insertResponse = page.waitForResponse(
    (resp) => resp.url().includes('/event/insertEvent') && resp.request().method() === 'POST',
    { timeout: 30_000 }
  )
  await dialog.getByText('추가 설정').click()
  // 단체복 수집 ON — 일정관리에 「단체복 설정」 버튼 노출(uniformCollectYn='Y')
  if (opts.collectUniform) {
    await dialog.getByRole('checkbox', { name: '단체복 정보 수집하기' }).check()
  }
  await dialog.getByRole('button', { name: '등록', exact: true }).click()

  const resp = await insertResponse
  expect(resp.status()).toBe(200)
  const created = (await resp.json()) as { success?: boolean; data?: { eventCode?: string } }
  expect(created.success, '행사 생성 실패(서버 검증)').toBe(true)
  const eventCode = created.data?.eventCode ?? ''
  expect(eventCode.length).toBeGreaterThan(0)

  // 성공 alert(등록되었습니다) 확인 → 모달 닫힘 (insertEvent 성공 시 alert 항상 노출 → 결정적 처리)
  await clickAlert(page)
  await expect(dialog).not.toBeVisible({ timeout: 10_000 })

  return { eventCode, title }
}

/**
 * PII 마스킹 해제 (SMS MU 인증 코드 999999) — 현재 AT 세션을 언마스킹(10분 TTL).
 * 해제 후 같은 AT 의 getUserList 등이 실명(언마스킹)으로 응답한다(참가자 개별 초대에 필요).
 * MU 타입은 서버가 세션 전화번호로 SMS 발송 → phoneNumber 는 형식만 채운다.
 */
export const unlockMaskingViaApi = async (
  request: import('@playwright/test').APIRequestContext,
  apiBaseUrl: string,
  accessToken: string
): Promise<boolean> => {
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const insResp = await request
    .post(`${apiBaseUrl}/mobileAuth/insertAuthSmsAuth`, {
      headers,
      data: { phoneNumber: '01000000000', authType: 'MU' },
    })
    .catch(() => null)
  if (!insResp || insResp.status() !== 200) return false
  const authKey = (await insResp.json()).data?.authKey as string | undefined
  if (!authKey) return false
  const verifyResp = await request
    .post(`${apiBaseUrl}/mobileAuth/updateAuthSmsAuthVerify`, {
      headers,
      data: { authKey, authCode: '999999', authType: 'MU' },
    })
    .catch(() => null)
  if (!verifyResp || verifyResp.status() !== 200) return false
  const grantResp = await request
    .post(`${apiBaseUrl}/security/pii/grantMaskUnlock`, {
      headers,
      data: { authKey, unmaskingReason: 'ETC' },
    })
    .catch(() => null)
  // grantMaskUnlock 은 rate limit(38002, 1시간 5회) 시 HTTP 200 + { success:false } 로 응답하므로
  // status 만 보지 말고 body.success 까지 확인해야 한다.
  if (!grantResp || grantResp.status() !== 200) return false
  return ((await grantResp.json()) as { success?: boolean }).success === true
}

/**
 * 행사 참가자 1명을 API 로 시드(마스킹 해제 → 회사 구성원 조회 → insertEventParticipantInvite).
 * 옵션 일부참가자 대상자 후보 등 "행사에 참가자가 있어야" 하는 플로우의 전제조건 마련용.
 * 반환: 초대한 구성원(코드·이름) 또는 null(초대 가능 구성원 없음).
 */
export const seedEventParticipantViaApi = async (
  page: Page,
  request: import('@playwright/test').APIRequestContext,
  apiBaseUrl: string,
  accessToken: string,
  eventCode: string
): Promise<{ userCode: string; userName: string } | null> => {
  const unlocked = await unlockMaskingViaApi(request, apiBaseUrl, accessToken)
  if (!unlocked) return null
  const clientNo =
    (await page.evaluate(() => {
      const raw = localStorage.getItem('auth-storage')
      return raw
        ? (JSON.parse(raw)?.state?.currentClient?.clientNo as number | undefined)
        : undefined
    })) ?? 0
  if (!clientNo) return null
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const orgResp = await request.post(`${apiBaseUrl}/orgnz/manage/getOrgnzList`, {
    headers,
    data: { pageNum: 1, pageSize: 200, targetClientNo: clientNo },
  })
  if (orgResp.status() !== 200) return null
  const orgs = (
    ((await orgResp.json()).data?.list ?? []) as {
      orgnzNo: number
      clientNo?: number
      memberCount?: number
    }[]
  ).filter((o) => o.clientNo === clientNo && (o.memberCount ?? 0) > 0)
  let member: { userCode: string; userName: string } | null = null
  for (const org of orgs) {
    const memResp = await request.post(`${apiBaseUrl}/user/manage/getUserList`, {
      headers,
      data: { orgnzNo: org.orgnzNo, pageNum: 1, pageSize: 10 },
    })
    if (memResp.status() !== 200) continue
    const members = ((await memResp.json()).data?.list ?? []) as {
      userCode?: string
      userName?: string
    }[]
    const found = members.find((m) => m.userCode && m.userName)
    if (found) {
      member = { userCode: found.userCode!, userName: found.userName! }
      break
    }
  }
  if (!member) return null
  const d = addDays(new Date(), 7)
  const inviteDeadlineDate = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const invResp = await request.post(
    `${apiBaseUrl}/event/participant/insertEventParticipantInvite`,
    {
      headers,
      data: {
        eventCode,
        userCode: member.userCode,
        userName: member.userName,
        eventRole: 'P',
        inviteDeadlineDate,
      },
    }
  )

  if (invResp.status() !== 200) return null
  const invBody = (await invResp.json()) as {
    success?: boolean
    data?: { userClientNo?: number }
  }
  if (!invBody.success) return null
  const userClientNo = invBody.data?.userClientNo
  if (!userClientNo) return null

  // 초대 직후 상태는 대기(W) → 옵션 세트 대상자/일정 참가자로 등록하려면 참가(P)로 승격(관리자 강제 변경).
  const statusResp = await request
    .post(`${apiBaseUrl}/event/participant/updateBulkParticipationStatus`, {
      headers,
      data: {
        eventCode,
        userClientNoList: [userClientNo],
        participationStatus: 'P',
      },
    })
    .catch(() => null)
  if (!statusResp || statusResp.status() !== 200 || !(await statusResp.json()).success) return null
  return member
}

/**
 * 구성원 초대(insertInviteUser) teardown — 이메일로 회사 조직들을 뒤져 초대 구성원을 찾아 철회.
 * insertInviteUser 는 void 반환이라 userClientNo 를 응답에서 못 얻어 이메일 검색으로 정리한다.
 */
export const cancelInviteByEmail = async (
  request: import('@playwright/test').APIRequestContext,
  apiBaseUrl: string,
  accessToken: string,
  clientNo: number,
  email: string
): Promise<void> => {
  if (!email || !accessToken || !apiBaseUrl || !clientNo) return
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const orgResp = await request
    .post(`${apiBaseUrl}/orgnz/manage/getOrgnzList`, {
      headers,
      data: { pageNum: 1, pageSize: 200, targetClientNo: clientNo },
    })
    .catch(() => null)
  if (!orgResp || orgResp.status() !== 200) return
  const orgs = (
    ((await orgResp.json()).data?.list ?? []) as {
      orgnzNo: number
      clientNo?: number
    }[]
  ).filter((o) => o.clientNo === clientNo)
  for (const org of orgs) {
    const memResp = await request
      .post(`${apiBaseUrl}/user/manage/getUserList`, {
        headers,
        data: {
          orgnzNo: org.orgnzNo,
          searchList: [{ searchKey: 'EMAIL', searchValue: email, searchType: 'E' }],
          pageNum: 1,
          pageSize: 10,
        },
      })
      .catch(() => null)
    if (!memResp || memResp.status() !== 200) continue
    const members = ((await memResp.json()).data?.list ?? []) as { userClientNo?: number }[]
    const found = members.find((m) => m.userClientNo)
    if (found) {
      await request
        .post(`${apiBaseUrl}/user/manage/updateCancelInvite`, {
          headers,
          data: { userClientNo: found.userClientNo },
        })
        .catch(() => {})
      return
    }
  }
}

/**
 * API 로 행사 정리 (teardown) — full cascade 후 삭제, 안 되면 취소(X) 폴백.
 *
 * 서버 정책 실측 (2026-06-12):
 * - 일정·참가 인원이 연결된 행사는 updateStateEvent 37010 거부 — silent catch 에 가려져 E2E 행사 누적 (trace 실측)
 * - 공유된 일정/옵션은 삭제 불가(37180) — 취소만 가능
 * - 수락(P)·거절(NP) 참가자는 cancelInvite 불가 — bulk 로 W 되돌린 후 철회
 * - 공유까지 간 행사는 모든 연결을 정리해도 삭제 불가 — updateCancelEvent(X 전환)가 종착 (X 는 37009 로 삭제 불가)
 *
 * @returns 'deleted'(물리 삭제) | 'cancelled'(X 전환) | 'failed'
 */
export const deleteEventViaApi = async (
  request: import('@playwright/test').APIRequestContext,
  apiBaseUrl: string,
  accessToken: string,
  eventCode: string
): Promise<'deleted' | 'cancelled' | 'failed'> => {
  if (!eventCode || !accessToken || !apiBaseUrl) return 'failed'
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const post = (endpoint: string, data: Record<string, unknown>) =>
    request.post(`${apiBaseUrl}${endpoint}`, { headers, data }).catch(() => null)
  const bodyOk = async (resp: Awaited<ReturnType<typeof post>>) =>
    resp != null &&
    resp.status() === 200 &&
    ((await resp.json().catch(() => null)) as { success?: boolean } | null)?.success !== false

  // 1) 일정 cascade — NORMAL: 삭제 → 거부분 일괄 취소 / OPTION: 세트 삭제 → 거부(공유 후 37180) 시 아이템 취소
  const listResp = await post('/event/schedule/getEventScheduleList', {
    eventCode,
    includeCancelledYn: 'N',
  })
  if (listResp && listResp.status() === 200) {
    const groups = ((await listResp.json()).data ?? []) as Array<{
      scheduleList?: Array<Record<string, unknown>>
    }>
    const cancelFallbackCodes: string[] = []
    for (const g of groups) {
      for (const row of g.scheduleList ?? []) {
        if (row.scheduleClassification === 'OPTION') {
          const optionScheduleNo = row.scheduleNo as number | undefined
          if (!optionScheduleNo) continue
          const setDel = await post('/event/option-schedule/updateStateEventOptionScheduleSet', {
            optionScheduleNo,
          })
          if (await bodyOk(setDel)) continue
          // 공유 후엔 세트 삭제 불가(37180) — 아이템 단위 취소 (unified row 의 itemList)
          const items = (row.itemList ?? []) as Array<Record<string, unknown>>
          let sortOrder = 0
          for (const it of items) {
            sortOrder++
            await post('/event/option-schedule/item/updateCancelEventOptionScheduleItem', {
              optionScheduleItemNo: it.optionScheduleItemNo,
              itemName: it.itemName,
              maxParticipantCount: it.maxParticipantCount,
              sortOrder: it.sortOrder ?? sortOrder,
              startDatetime: it.startDatetime,
              endDatetime: it.endDatetime,
            })
          }
          continue
        }
        const scheduleCode = (row.scheduleCode ?? row.eventScheduleCode) as string | undefined
        if (!scheduleCode) continue
        const delResp = await post('/event/schedule/updateStateEventSchedule', {
          eventCode,
          eventScheduleCode: scheduleCode,
        })
        // 공유된 일정은 삭제 거부 — 일정 취소로 폴백
        if (!(await bodyOk(delResp))) cancelFallbackCodes.push(scheduleCode)
      }
    }
    if (cancelFallbackCodes.length > 0) {
      await post('/event/schedule/updateCancelEventSchedule', {
        eventCode,
        eventScheduleCodeList: cancelFallbackCodes,
      })
    }
  }

  // 2) 참가자 cascade — P/NP 는 W 되돌린 뒤 초대 철회
  const partResp = await post('/event/participant/getEventParticipantList', {
    eventCode,
    pageNum: 1,
    pageSize: 200,
  })
  if (partResp && partResp.status() === 200) {
    const userClientNoList = (
      ((await partResp.json()).data?.list ?? []) as {
        userClientNo: number
      }[]
    ).map((p) => p.userClientNo)
    if (userClientNoList.length > 0) {
      await post('/event/participant/updateBulkParticipationStatus', {
        eventCode,
        userClientNoList,
        participationStatus: 'W',
      })
      await post('/event/participant/cancelInvite', { eventCode, userClientNoList })
    }
  }

  // 3) 행사 삭제 → 거부 시 취소(X) 폴백 → 둘 다 실패면 warn (silent 금지 — 누적 신호)
  if (await bodyOk(await post('/event/updateStateEvent', { eventCode }))) return 'deleted'
  if (await bodyOk(await post('/event/updateCancelEvent', { eventCode }))) return 'cancelled'
  console.warn(`[teardown] 삭제·취소 모두 거부 — ${eventCode} 누적 가능`)
  return 'failed'
}
