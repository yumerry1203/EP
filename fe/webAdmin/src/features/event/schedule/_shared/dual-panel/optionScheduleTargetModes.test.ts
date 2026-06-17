import { resolveTargetModalBehavior, type ResolveTargetModalParams } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetModes'
import type { ParticipantInfo } from '@/features/event/schedule/types'

const p = (userCode: string): ParticipantInfo => ({
  userClientNo: 0,
  userCode,
  nickname: userCode,
  orgnzName: '',
})

const targetMgmt = (over: Partial<ResolveTargetModalParams['targetMgmt']> = {}) => ({
  allParticipants: [p('A'), p('B')],
  initialScheduleParticipants: [p('A')],
  isLoadingParticipants: false,
  isSaving: false,
  save: jest.fn(),
  ...over,
})

const baseCtx = {
  tab: 'individual' as const,
  scheduleParticipants: [] as ParticipantInfo[],
  uploadedFile: null as File | null,
  uploadedFileError: '',
}

describe('resolveTargetModalBehavior — A. staging(신규 세트 등록)', () => {
  const onConfirm = jest.fn()
  const onConfirmBulk = jest.fn()
  const closeModal = jest.fn()
  const uploadBulk = jest.fn()
  const make = (
    hasTabs = true,
    stagingOver: Partial<NonNullable<ResolveTargetModalParams['staging']>> = {},
  ) =>
    resolveTargetModalBehavior({
      hasTabs,
      optionScheduleNo: undefined,
      staging: {
        candidates: [p('X'), p('Y')],
        initialSelected: [p('X')],
        isLoading: true,
        onConfirm,
        onConfirmBulk,
        ...stagingOver,
      },
      targetMgmt: targetMgmt(),
      uploadBulk,
      closeModal,
    })

  beforeEach(() => jest.clearAllMocks())

  it('후보를 staging.candidates 로, 초기선택을 initialSelected 로 노출', () => {
    const b = make()
    expect(b.participants.map((r) => r.userCode)).toEqual(['X', 'Y'])
    expect(b.initialSelected.map((r) => r.userCode)).toEqual(['X'])
    expect(b.isLoading).toBe(true)
    expect(b.trackAvailable).toBe(true)
    expect(b.showTabs).toBe(true)
  })

  it('isBulkUploading 이면 isSaving=true (업로드 중 confirm 비활성)', () => {
    expect(make().isSaving).toBe(false)
    expect(make(true, { isBulkUploading: true }).isSaving).toBe(true)
  })

  it('individual: 선택 0명이면 비활성, 1명 이상이면 활성', () => {
    const b = make()
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [] })).toBe(true)
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [p('X')] })).toBe(false)
  })

  it('bulk(엑셀): 파일 없음/에러면 비활성, 정상 파일이면 활성', () => {
    const b = make()
    const file = new File(['x'], 'a.xlsx')
    expect(b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: null })).toBe(true)
    expect(
      b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: file, uploadedFileError: '형식오류' }),
    ).toBe(true)
    expect(b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: file })).toBe(false)
  })

  it('bulk(엑셀): onConfirmBulk 미제공이면 파일이 있어도 비활성', () => {
    const b = make(true, { onConfirmBulk: undefined })
    const file = new File(['x'], 'a.xlsx')
    expect(b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: file })).toBe(true)
  })

  it('confirm(individual): onConfirm(선택) 후 모달 닫기', () => {
    const b = make()
    const sel = [p('X')]
    b.confirm({ ...baseCtx, tab: 'individual', scheduleParticipants: sel })
    expect(onConfirm).toHaveBeenCalledWith(sel)
    expect(closeModal).toHaveBeenCalledTimes(1)
  })

  it('confirm(bulk): onConfirmBulk(file) 호출 (개별 onConfirm·closeModal 은 미호출)', async () => {
    const b = make()
    const file = new File(['x'], 'a.xlsx')
    await b.confirm({ ...baseCtx, tab: 'bulk', uploadedFile: file })
    expect(onConfirmBulk).toHaveBeenCalledWith(file)
    expect(onConfirm).not.toHaveBeenCalled()
    expect(closeModal).not.toHaveBeenCalled()
  })

  it('confirm(bulk): 파일 없으면 onConfirmBulk 미호출(가드)', async () => {
    const b = make()
    await b.confirm({ ...baseCtx, tab: 'bulk', uploadedFile: null })
    expect(onConfirmBulk).not.toHaveBeenCalled()
  })
})

describe('resolveTargetModalBehavior — C. noTabs(수정/조회 — 전체 교체)', () => {
  const closeModal = jest.fn()
  const uploadBulk = jest.fn()
  const make = (optionScheduleNo: number | undefined, save = jest.fn()) =>
    resolveTargetModalBehavior({
      hasTabs: false,
      optionScheduleNo,
      targetMgmt: targetMgmt({ save }),
      uploadBulk,
      closeModal,
    })

  beforeEach(() => jest.clearAllMocks())

  it('Target 관리 데이터 노출 + 탭 없음 + trackAvailable=false', () => {
    const b = make(10)
    expect(b.participants.map((r) => r.userCode)).toEqual(['A', 'B'])
    expect(b.initialSelected.map((r) => r.userCode)).toEqual(['A'])
    expect(b.showTabs).toBe(false)
    expect(b.trackAvailable).toBe(false)
  })

  it('optionScheduleNo 유효하면 빈 목록(전원 제거)도 확정 가능', () => {
    const b = make(10)
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [] })).toBe(false)
  })

  it('optionScheduleNo 없으면 비활성', () => {
    expect(make(undefined).isConfirmDisabled(baseCtx)).toBe(true)
  })

  it('confirm: 최종 목록 전체를 userCode 로 저장(0명 포함)', () => {
    const save = jest.fn()
    make(10, save).confirm({ ...baseCtx, scheduleParticipants: [p('A'), p('B')] })
    expect(save).toHaveBeenCalledWith(['A', 'B'])
  })
})

describe('resolveTargetModalBehavior — B. tabs(기존 세트 등록 — 개별 + 일괄)', () => {
  const closeModal = jest.fn()
  const make = (optionScheduleNo: number | undefined, save = jest.fn(), uploadBulk = jest.fn()) =>
    resolveTargetModalBehavior({
      hasTabs: true,
      optionScheduleNo,
      targetMgmt: targetMgmt({ save }),
      uploadBulk,
      closeModal,
    })

  beforeEach(() => jest.clearAllMocks())

  it('탭 노출 + trackAvailable=true', () => {
    const b = make(10)
    expect(b.showTabs).toBe(true)
    expect(b.trackAvailable).toBe(true)
  })

  it('optionScheduleNo 없으면 탭 무관 비활성', () => {
    const b = make(undefined)
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [p('A')] })).toBe(true)
  })

  it('individual: 선택 0명 비활성 / 1명 이상 활성', () => {
    const b = make(10)
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [] })).toBe(true)
    expect(b.isConfirmDisabled({ ...baseCtx, scheduleParticipants: [p('A')] })).toBe(false)
  })

  it('bulk: 파일 없음/에러면 비활성, 정상 파일이면 활성', () => {
    const b = make(10)
    const file = new File(['x'], 'a.xlsx')
    expect(b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: null })).toBe(true)
    expect(
      b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: file, uploadedFileError: '형식오류' }),
    ).toBe(true)
    expect(b.isConfirmDisabled({ ...baseCtx, tab: 'bulk', uploadedFile: file })).toBe(false)
  })

  it('confirm(individual): save(userCodes)', async () => {
    const save = jest.fn().mockResolvedValue(undefined)
    await make(10, save).confirm({ ...baseCtx, tab: 'individual', scheduleParticipants: [p('A')] })
    expect(save).toHaveBeenCalledWith(['A'])
  })

  it('confirm(bulk): uploadBulk(file)', async () => {
    const uploadBulk = jest.fn().mockResolvedValue(undefined)
    const file = new File(['x'], 'a.xlsx')
    await make(10, jest.fn(), uploadBulk).confirm({ ...baseCtx, tab: 'bulk', uploadedFile: file })
    expect(uploadBulk).toHaveBeenCalledWith(file)
  })

  it('confirm(individual) 선택 0명이면 save 미호출(가드)', async () => {
    const save = jest.fn()
    await make(10, save).confirm({ ...baseCtx, tab: 'individual', scheduleParticipants: [] })
    expect(save).not.toHaveBeenCalled()
  })
})
