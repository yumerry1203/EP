import { mapRoomExcelUploadResult } from '@/features/event/room/excel-register/mapRoomExcelUploadResult'

describe('mapRoomExcelUploadResult', () => {
  it('failRowList·redisKey를 BulkUploadResultSummary로 매핑한다', () => {
    const result = mapRoomExcelUploadResult({
      success: true,
      totalCount: 3,
      successCount: 2,
      failCount: 1,
      redisKey: 'room-fail-key',
      failRowList: [
        {
          sheetName: '객실',
          rowNumber: 3,
          columnName: '층',
          inputValue: 'x',
          failReason: '유효하지 않은 값',
        },
      ],
    })

    expect(result).toEqual({
      successCount: 2,
      failCount: 1,
      failListKey: 'room-fail-key',
      rows: [
        {
          sheetName: '객실',
          rowNumber: 3,
          columnName: '층',
          inputValue: 'x',
          failReason: '유효하지 않은 값',
        },
      ],
    })
  })

  it('failRowList가 없으면 빈 rows로 매핑한다', () => {
    const result = mapRoomExcelUploadResult({
      success: true,
      totalCount: 5,
      successCount: 5,
      failCount: 0,
    })

    expect(result.rows).toEqual([])
    expect(result.failListKey).toBeUndefined()
  })
})
