import {
  normalizeOptionScheduleTargetExcelUploadResponse,
  getOptionScheduleTargetValidatedUserCodes,
} from './schedule'

describe('normalizeOptionScheduleTargetExcelUploadResponse', () => {
  it('레거시 string[] 응답을 UploadPayloadResponse로 정규화한다', () => {
    const normalized = normalizeOptionScheduleTargetExcelUploadResponse(['U01', 'U02'])
    expect(normalized.success).toBe(true)
    expect(normalized.failCount).toBe(0)
    expect(getOptionScheduleTargetValidatedUserCodes(normalized)).toEqual(['U01', 'U02'])
  })

  it('UploadPayloadResponse는 그대로 반환한다', () => {
    const payload = {
      success: false,
      totalCount: 1,
      successCount: 0,
      failCount: 1,
      failRowList: [{ failReason: '오류' }],
    }
    expect(normalizeOptionScheduleTargetExcelUploadResponse(payload)).toBe(payload)
  })
})
