/**
 * 행사관리 · 행사 인원(참가자 개별 초대 + 일괄초대 양식 엑셀 다운로드) UI 변이 E2E (self-cleaning)
 *
 * 로그인 → 행사 생성 → PII 마스킹 해제(SMS MU 999999) → 회사 구성원 1명(언마스킹 코드·이름) 조회
 *   → 참가자 개별 초대 → 일괄초대 양식(엑셀) 다운로드. 초대 참가자는 행사 teardown 으로 정리.
 *
 * 참가자 개별 초대는 기존 구성원의 **언마스킹 이름**이 필요하다(목록 API 는 PII 마스킹 적용). 따라서
 *   먼저 마스킹 해제(grantMaskUnlock) 후 getUserList 가 실명을 반환하게 한 뒤 초대한다.
 * 전제: E2E_PASSWORD, E2E_ADMIN_EMAIL(또는 OWNER01), dev SMS 인증 코드 999999 통용.
 * 실행: pnpm -F webAdmin e2e e2e/ui-event-member.spec.ts
 */
import { type APIRequestContext, expect, test } from '@playwright/test'

import { e2eCredentials, hasE2ePassword } from './fixtures/e2eCredentials'
import {
  clickAlert,
  createEventViaUI,
  deleteEventViaApi,
  gotoEventRouteAndWait,
  loginAdminAndCapture,
  submitAndExpectSuccess,
  unlockMaskingViaApi,
} from './fixtures/uiEventHelpers'

const describeIfServer =
  hasE2ePassword() && e2eCredentials.adminEmail.length > 0 ? test.describe : test.describe.skip

/** 행사 회사(clientNo) 조직 중 구성원이 있는 조직의 첫 구성원(코드·이름) 조회 — 마스킹 해제 후 실명 반환 */
const fetchInvitableMember = async (
  request: APIRequestContext,
  apiBaseUrl: string,
  accessToken: string,
  clientNo: number,
): Promise<{ userCode: string; userName: string } | null> => {
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  const orgResp = await request.post(`${apiBaseUrl}/orgnz/manage/getOrgnzList`, {
    headers,
    data: { pageNum: 1, pageSize: 200, targetClientNo: clientNo },
  })
  if (orgResp.status() !== 200) return null
  const orgs = (((await orgResp.json()).data?.list ?? []) as {
    orgnzNo: number
    clientNo?: number
    memberCount?: number
  }[]).filter((o) => o.clientNo === clientNo && (o.memberCount ?? 0) > 0)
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
    if (found) return { userCode: found.userCode!, userName: found.userName! }
  }
  return null
}

describeIfServer('행사관리 · 행사 인원(참가자 초대 + 엑셀) (self-cleaning)', () => {
  let eventCode = ''
  let accessToken = ''
  let apiBaseUrl = ''

  test.afterAll(async ({ request }) => {
    await deleteEventViaApi(request, apiBaseUrl, accessToken, eventCode)
  })

  test('참가자 개별 초대 + 일괄초대 양식 다운로드/업로드(엑셀)', async ({ page, request }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1600, height: 1200 })

    await test.step('로그인 + 행사 생성', async () => {
      ;({ accessToken, apiBaseUrl } = await loginAdminAndCapture(page))
      // 단체복 수집 ON 으로 생성 → 단체복 설정 버튼 노출
      const created = await createEventViaUI(page, { collectUniform: true })
      eventCode = created.eventCode
      expect(eventCode.length).toBeGreaterThan(0)
    })

    const member = await test.step('마스킹 해제(999999) + 회사 구성원 조회', async () => {
      const unlocked = await unlockMaskingViaApi(request, apiBaseUrl, accessToken)
      expect(unlocked, 'PII 마스킹 해제(SMS MU 999999) 실패').toBe(true)
      const clientNo =
        (await page.evaluate(() => {
          const raw = localStorage.getItem('auth-storage')
          return raw
            ? (JSON.parse(raw)?.state?.currentClient?.clientNo as number | undefined)
            : undefined
        })) ?? 0
      expect(clientNo).toBeGreaterThan(0)
      return fetchInvitableMember(request, apiBaseUrl, accessToken, clientNo)
    })

    await test.step('참가자 개별 초대', async () => {
      expect(member, '초대 가능한 회사 구성원이 없음').toBeTruthy()
      await gotoEventRouteAndWait(page, '/event/member/list', eventCode)

      const inviteBtn = page.getByRole('button', { name: '참가자 초대' }).first()
      await expect(inviteBtn).toBeEnabled({ timeout: 15_000 })
      await inviteBtn.click()

      const dlg = page.getByRole('dialog')
      await expect(dlg).toBeVisible({ timeout: 10_000 })
      await dlg.getByPlaceholder('구성원 코드를 입력해 주세요.').fill(member!.userCode)
      await dlg.getByPlaceholder('초대할 구성원의 이름을 입력해 주세요.').fill(member!.userName)

      await submitAndExpectSuccess(
        page,
        '/event/participant/insertEventParticipantInvite',
        () => dlg.getByRole('button', { name: '초대', exact: true }).click(),
        '참가자 초대 실패',
      )

      const alertDlg = page.getByRole('alertdialog')
      await expect(alertDlg).toBeVisible({ timeout: 10_000 })
      await alertDlg.getByRole('button', { name: '확인', exact: true }).click()
    })

    await test.step('단체복 설정 등록', async () => {
      // 단체복 수집 ON 이므로 「단체복 설정」 버튼 노출
      await page.getByRole('button', { name: '단체복 설정' }).first().click()
      const dlg = page.getByRole('dialog').filter({ hasText: '행사 단체복 설정' })
      await expect(dlg).toBeVisible({ timeout: 10_000 })

      // 명칭 + 옵션 1개(기본 3행 빈값 → 첫 행 채움). 마감은 기본 option1(초대 마감일과 동일)
      await dlg.getByPlaceholder(/티셔츠/).fill('E2E단체복')
      await dlg.getByPlaceholder(/사이즈/).first().fill('S')

      await submitAndExpectSuccess(
        page,
        '/event/uniform/admin/insertEventUniformSetting',
        () => dlg.getByRole('button', { name: '등록', exact: true }).click(),
        '단체복 설정 등록 실패',
      )
      await clickAlert(page, '확인', '단체복 설정이 등록되었습니다')
      await expect(dlg).not.toBeVisible({ timeout: 10_000 })
    })

    await test.step('일괄초대 양식(엑셀) 다운로드', async () => {
      await page.getByRole('button', { name: '참가자 초대' }).first().click()
      const dlg = page.getByRole('dialog')
      await expect(dlg).toBeVisible({ timeout: 10_000 })
      await dlg.getByRole('tab', { name: '일괄초대' }).click()

      const tplResp = page.waitForResponse(
        (r) =>
          r
            .url()
            .includes('/event/participant/file/downloadExcelEventParticipantInviteTemplate') &&
          r.request().method() === 'POST',
        { timeout: 30_000 },
      )
      await dlg.getByRole('button', { name: '양식 다운로드' }).click()
      const resp = await tplResp
      expect(resp.status()).toBe(200)
    })

    await test.step('일괄초대 엑셀 업로드 경로 검증 (빈 템플릿)', async () => {
      const dlg = page.getByRole('dialog')
      // 실 템플릿(빈 양식)을 API 로 받아 그대로 업로드 — 업로드 호출 경로/응답(200) 검증.
      // (유효 데이터 행 작성은 xlsx 라이브러리 부재로 제외; 데이터 채운 업로드는 api-full-lifecycle 위임)
      const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
      const tpl = await request.post(
        `${apiBaseUrl}/event/participant/file/downloadExcelEventParticipantInviteTemplate`,
        { headers, data: { eventCode } },
      )
      expect(tpl.status()).toBe(200)
      const buffer = await tpl.body()

      await dlg.locator('input[type="file"]').setInputFiles({
        name: '참가자_일괄초대_양식.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer,
      })

      const upResp = page.waitForResponse(
        (r) =>
          r.url().includes('/event/participant/file/uploadExcelEventParticipantInvite') &&
          r.request().method() === 'POST',
        { timeout: 30_000 },
      )
      await dlg.getByRole('button', { name: '등록', exact: true }).click()
      const resp = await upResp
      expect(resp.status()).toBe(200) // 업로드 경로 정상(빈 템플릿은 데이터 0건 처리)
    })
  })
})

