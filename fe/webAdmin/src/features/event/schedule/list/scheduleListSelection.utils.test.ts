import type { MergedDayRow } from '@/features/event/schedule/list/buildMergedDayRows'
import { collectBulkSelection, filterSchedules } from '@/features/event/schedule/list/scheduleListSelection.utils'
import type { Schedule } from '@/features/event/schedule/types'

// ──────────────────────────────────────────────
// 헬퍼
// ──────────────────────────────────────────────

const makeSchedule = (overrides: Partial<Schedule> & { id: string }): Schedule => ({
  title: 'test',
  destination: '',
  participantsCount: 0,
  ...overrides,
})

const makeScheduleRow = (schedule: Schedule): MergedDayRow => ({
  kind: 'schedule',
  schedule,
  sortKey: '202601010900',
})

// ──────────────────────────────────────────────
// filterSchedules
// ──────────────────────────────────────────────

describe('filterSchedules', () => {
  const normal = makeSchedule({ id: 'n1' })
  const canceled = makeSchedule({ id: 'c1', isCanceled: true })

  it('showCanceled=true이면 취소 일정 포함 전체 반환', () => {
    expect(filterSchedules([normal, canceled], true)).toHaveLength(2)
  })

  it('showCanceled=false이면 취소 일정 제외', () => {
    const result = filterSchedules([normal, canceled], false)
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('n1')
  })

  it('빈 배열 입력 시 빈 배열 반환', () => {
    expect(filterSchedules([], false)).toHaveLength(0)
  })
})

// ──────────────────────────────────────────────
// collectBulkSelection
// ──────────────────────────────────────────────

describe('collectBulkSelection', () => {
  // ── 케이스 1: isShared=false이면 옵션일정은 포함 안 됨, 일반 일정만 포함 ──

  it('isShared=false이면 일반 일정(비취소)만 bulkSelectIds에 포함', () => {
    const normal = makeSchedule({ id: 's1' })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [makeSchedule({ id: 'c1' })],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(normal), makeScheduleRow(optParent)]

    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection(merged, false, false)

    expect(bulkSelectIds).toEqual(['s1'])
    expect(optionScheduleIdSet.size).toBe(0)
  })

  it('isShared=false이면 optionSet 행의 자식도 포함되지 않음', () => {
    const merged: MergedDayRow[] = [
      {
        kind: 'optionSet',
        sortKey: '202601010900',
        optionSet: {
          optionScheduleNo: 1,
          optionScheduleCode: 'OS001',
          optionScheduleName: '옵션세트A',
          eventDate: '20260101',
          startDatetime: '202601010900',
          endDatetime: '202601011200',
          allTargetYn: 'Y',
          registrationDeadlineDate: '20260101',
          targetRegisteredCount: 5,
          targetDisplayText: '전체',
          selectionCount: 0,
          activeItemCount: 1,
          requiresTargetRegistrationYn: 'N',
          requiresAutoAssignConfigYn: 'N',
          requiresCapacityWarningYn: 'N',
          itemList: [
            {
              optionScheduleItemNo: 10,
              itemName: '옵션1',
              startDatetime: '202601010900',
              endDatetime: '202601011200',
              maxParticipantCount: 10,
              participantCount: 0,
              cancelYn: 'N',
              sortOrder: 1,
              detailList: [],
            },
          ],
        },
      },
    ]

    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection(merged, false, false)

    expect(bulkSelectIds).toHaveLength(0)
    expect(optionScheduleIdSet.size).toBe(0)
  })

  // ── 케이스 2: isShared=true이면 취소 안 된 옵션일정 포함 ──

  it('isShared=true이면 옵션 자식(비취소)이 bulkSelectIds·optionScheduleIdSet 양쪽에 포함', () => {
    const child = makeSchedule({ id: 'c1' })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [child],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(optParent)]

    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).toContain('c1')
    expect(optionScheduleIdSet.has('c1')).toBe(true)
  })

  it('isShared=true이더라도 일반 일정(비취소)은 bulkSelectIds에만 포함(optionScheduleIdSet 제외)', () => {
    const normal = makeSchedule({ id: 's1' })
    const merged: MergedDayRow[] = [makeScheduleRow(normal)]

    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).toContain('s1')
    expect(optionScheduleIdSet.has('s1')).toBe(false)
  })

  // ── 케이스 3: showCanceled=false이면 취소된 일정 제외 ──

  it('showCanceled=false이면 취소된 일반 일정은 bulkSelectIds에서 제외', () => {
    const canceled = makeSchedule({ id: 's1', isCanceled: true })
    const merged: MergedDayRow[] = [makeScheduleRow(canceled)]

    const { bulkSelectIds } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).toHaveLength(0)
  })

  it('showCanceled=false이면 취소된 옵션 자식은 포함되지 않음', () => {
    const canceledChild = makeSchedule({ id: 'c1', isCanceled: true })
    const activeChild = makeSchedule({ id: 'c2' })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [canceledChild, activeChild],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(optParent)]

    const { bulkSelectIds } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).not.toContain('c1')
    expect(bulkSelectIds).toContain('c2')
  })

  it('showCanceled=true이면 취소된 일정도 bulkSelectIds에 포함되지 않음 (isCanceled 조건은 여전히 적용)', () => {
    // filterSchedules는 showCanceled=true면 취소 항목을 통과시키지만,
    // collectBulkSelection 내부의 `if (c.isCanceled) continue` 가드가 여전히 막는다.
    const canceledChild = makeSchedule({ id: 'c1', isCanceled: true })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [canceledChild],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(optParent)]

    const { bulkSelectIds } = collectBulkSelection(merged, true, true)

    expect(bulkSelectIds).not.toContain('c1')
  })

  // ── 케이스 4: suppressManagementChrome=true인 자식 제외 ──

  it('suppressManagementChrome=true인 옵션 자식은 bulkSelectIds에서 제외', () => {
    const suppressed = makeSchedule({ id: 'c1', suppressManagementChrome: true })
    const normal = makeSchedule({ id: 'c2' })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [suppressed, normal],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(optParent)]

    const { bulkSelectIds } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).not.toContain('c1')
    expect(bulkSelectIds).toContain('c2')
  })

  // ── 혼합: 일반 + 옵션 혼재 ──

  it('일반 일정과 옵션 일정이 혼재할 때 각각 올바르게 분류', () => {
    const normal = makeSchedule({ id: 's1' })
    const child1 = makeSchedule({ id: 'c1' })
    const child2 = makeSchedule({ id: 'c2', isCanceled: true })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [child1, child2],
    })

    const merged: MergedDayRow[] = [makeScheduleRow(normal), makeScheduleRow(optParent)]

    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).toContain('s1')
    expect(bulkSelectIds).toContain('c1')
    expect(bulkSelectIds).not.toContain('c2')
    expect(optionScheduleIdSet.has('c1')).toBe(true)
    expect(optionScheduleIdSet.has('s1')).toBe(false)
  })

  it('빈 merged 배열이면 빈 결과 반환', () => {
    const { bulkSelectIds, optionScheduleIdSet } = collectBulkSelection([], false, true)
    expect(bulkSelectIds).toHaveLength(0)
    expect(optionScheduleIdSet.size).toBe(0)
  })

  // ── scheduleCodeById: 선택 id(eventScheduleNo) → eventScheduleCode 매핑 ──
  // 전체참가 API(updateEventScheduleParticipant)의 eventScheduleCodeList는 OpenAPI 상 일정코드 목록이므로
  // UI 식별자(번호)가 아니라 코드를 전송해야 한다.

  it('scheduleCodeById: 일반 일정만 id → eventScheduleCode 로 매핑(옵션·취소 제외)', () => {
    const normal = makeSchedule({ id: '101', scheduleCode: 'ESCH0001' })
    const canceled = makeSchedule({ id: '102', scheduleCode: 'ESCH0002', isCanceled: true })
    const child = makeSchedule({ id: 'c1', scheduleCode: 'ESCH0003' })
    const optParent = makeSchedule({
      id: 'p1',
      isOptionSchedule: true,
      children: [child],
    })

    const merged: MergedDayRow[] = [
      makeScheduleRow(normal),
      makeScheduleRow(canceled),
      makeScheduleRow(optParent),
    ]

    const { scheduleCodeById } = collectBulkSelection(merged, false, true)

    expect(scheduleCodeById.get('101')).toBe('ESCH0001') // 일반 일정만 매핑
    expect(scheduleCodeById.has('102')).toBe(false) // 취소 제외
    expect(scheduleCodeById.has('c1')).toBe(false) // 옵션 자식 제외
  })

  it('scheduleCodeById: scheduleCode 없는 일반 일정은 매핑에서 제외(잘못된 값 전송 방지)', () => {
    const noCode = makeSchedule({ id: '201' })
    const merged: MergedDayRow[] = [makeScheduleRow(noCode)]

    const { bulkSelectIds, scheduleCodeById } = collectBulkSelection(merged, false, true)

    expect(bulkSelectIds).toContain('201') // 체크 가능 목록엔 포함
    expect(scheduleCodeById.has('201')).toBe(false) // 코드 없으면 전송 대상에서 제외
  })
})
