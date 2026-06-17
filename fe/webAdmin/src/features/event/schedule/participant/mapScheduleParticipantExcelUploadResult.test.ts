import { mapScheduleParticipantExcelUploadResult } from '@/features/event/schedule/participant/mapScheduleParticipantExcelUploadResult'

describe('mapScheduleParticipantExcelUploadResult', () => {
  it('failRowList·redisKey를 BulkUploadResultSummary로 매핑한다', () => {
    const result = mapScheduleParticipantExcelUploadResult({
      success: false,
      totalCount: 3,
      successCount: 2,
      failCount: 1,
      redisKey: 'schedule-fail-key',
      failRowList: [
        {
          sheetName: '일정 참가자 등록',
          rowNumber: 6,
          columnName: '구성원코드',
          inputValue: 'U01',
          failReason: '존재하지 않거나 참가 수락하지 않은 구성원입니다.',
        },
      ],
    })

    expect(result.failListKey).toBe('schedule-fail-key')
    expect(result.rows[0]?.failReason).toContain('참가 수락')
  })
})
