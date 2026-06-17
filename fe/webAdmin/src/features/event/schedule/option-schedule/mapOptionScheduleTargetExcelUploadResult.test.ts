import { mapOptionScheduleTargetExcelUploadResult } from './mapOptionScheduleTargetExcelUploadResult'

describe('mapOptionScheduleTargetExcelUploadResult', () => {
  it('failRowList·redisKey를 BulkUploadResultSummary로 매핑한다', () => {
    const result = mapOptionScheduleTargetExcelUploadResult({
      success: false,
      totalCount: 2,
      successCount: 1,
      failCount: 1,
      redisKey: 'option-target-fail-key',
      failRowList: [
        {
          sheetName: '접수 대상자 등록',
          rowNumber: 3,
          columnName: '구성원코드',
          inputValue: 'U99',
          failReason: '존재하지 않는 구성원입니다.',
        },
      ],
    })

    expect(result.failListKey).toBe('option-target-fail-key')
    expect(result.failCount).toBe(1)
    expect(result.rows[0]?.failReason).toContain('존재하지')
  })
})
