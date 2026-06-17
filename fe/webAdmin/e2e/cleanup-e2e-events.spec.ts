/**
 * E2E 누적 행사 일괄 정리 유틸리티 (opt-in — 평소 스위트에서 제외)
 *
 * teardown 실패(37010 — 일정·참가자 동반 행사 삭제 거부가 silent catch 에 가려짐)로
 * dev 서버에 누적된 `E2E_` 접두 행사를 `deleteEventViaApi` full cascade 로 정리한다.
 * 공유까지 간 행사는 서버 정책상 물리 삭제 불가 — 취소(X) 전환이 종착 (헬퍼 주석 참조).
 *
 * 안전장치: eventTitle 이 `E2E_` 로 시작하는 행사만 대상 — 실데이터 미접촉.
 * 실행: E2E_CLEANUP=1 pnpm -F webAdmin exec playwright test e2e/cleanup-e2e-events.spec.ts
 */
import { expect, test } from '@playwright/test'

import { hasE2ePassword } from './fixtures/e2eCredentials'
import { deleteEventViaApi, loginAdminAndCapture } from './fixtures/uiEventHelpers'

const describeIfEnabled =
  hasE2ePassword() && process.env.E2E_CLEANUP === '1' ? test.describe : test.describe.skip

describeIfEnabled('E2E 누적 행사 일괄 정리 (E2E_CLEANUP=1 opt-in)', () => {
  test('E2E_ 접두 행사 전수 cascade 정리 (삭제 또는 취소 X 전환)', async ({ page, request }) => {
    test.setTimeout(600_000)

    const { accessToken, apiBaseUrl } = await loginAdminAndCapture(page)
    expect(accessToken.length).toBeGreaterThan(0)
    const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }

    const fetchTargets = async () => {
      const found: { eventCode: string; eventTitle: string; progressStatus: string }[] = []
      for (let pageNum = 1; pageNum <= 10; pageNum++) {
        const resp = await request.post(`${apiBaseUrl}/event/getEventList`, {
          headers,
          data: { pageNum, pageSize: 100 },
        })
        expect(resp.status()).toBe(200)
        const list = ((await resp.json()).data?.list ?? []) as {
          eventCode: string
          eventTitle: string
          progressStatus: string
        }[]
        found.push(...list.filter((e) => /^E2E_/.test(e.eventTitle)))
        if (list.length < 100) break
      }
      return found
    }

    // 취소(X)는 이미 정리된 상태 — 활성만 대상
    const targets = (await fetchTargets()).filter((e) => e.progressStatus !== 'X')
    console.info(`[cleanup] 활성 E2E_ 행사 ${targets.length}건 발견`)

    const counts = { deleted: 0, cancelled: 0, failed: 0 }
    for (const t of targets) {
      const result = await deleteEventViaApi(request, apiBaseUrl, accessToken, t.eventCode)
      counts[result]++
    }
    console.info(
      `[cleanup] 삭제 ${counts.deleted} · 취소(X) ${counts.cancelled} · 실패 ${counts.failed}`
    )

    const remaining = (await fetchTargets()).filter((e) => e.progressStatus !== 'X')
    if (remaining.length > 0) {
      console.warn(
        `[cleanup] 활성 잔존 ${remaining.length}건: ${remaining
          .map((r) => `${r.eventCode}(${r.eventTitle})`)
          .join(', ')}`
      )
    } else {
      console.info('[cleanup] 활성 E2E_ 행사 0건 — 정리 완료')
    }
    expect(counts.failed).toBe(0)
  })
})
