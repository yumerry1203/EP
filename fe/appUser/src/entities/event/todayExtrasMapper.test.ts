import { mapTodayAssignedRoom, mapTodayUniformInfo } from './todayExtrasMapper'

describe('mapTodayUniformInfo', () => {
  it('uniformInfo 없으면 빈 배열', () => {
    expect(mapTodayUniformInfo(undefined)).toEqual([])
    expect(mapTodayUniformInfo(null)).toEqual([])
  })

  it('optionList 비어있으면 빈 배열', () => {
    expect(
      mapTodayUniformInfo({
        uniformCategoryName: '단체티',
        optionList: [],
        uniformInputDeadlineDate: '20261231',
      })
    ).toEqual([])
  })

  it('카테고리·옵션목록·선택값·마감일을 Option 1행으로 매핑', () => {
    const rows = mapTodayUniformInfo({
      uniformCategoryName: '단체티',
      selectedUniformOptionNo: 22,
      uniformInputDeadlineDate: '20261231',
      optionList: [
        { uniformOptionNo: 11, optionName: 'S' },
        { uniformOptionNo: 22, optionName: 'M' },
      ],
    })
    expect(rows).toEqual([
      {
        title: '단체티',
        option: 'M',
        date: '20261231',
        deadlineYmd: '20261231',
        choices: [
          { value: '11', label: 'S' },
          { value: '22', label: 'M' },
        ],
      },
    ])
  })

  it('선택값(selectedUniformOptionNo) 없으면 option 빈 문자열', () => {
    const rows = mapTodayUniformInfo({
      uniformCategoryName: '단체티',
      uniformInputDeadlineDate: '20261231',
      optionList: [{ uniformOptionNo: 11, optionName: 'S' }],
    })
    expect(rows[0].option).toBe('')
  })
})

describe('mapTodayAssignedRoom', () => {
  it('assignedRoom 없으면 미배정 + hasRoomAssignment=false', () => {
    expect(mapTodayAssignedRoom(undefined)).toEqual({
      roomInfo: {
        propertyName: undefined,
        type: '미배정',
        num: '-',
        mate: [],
        stayScheduleLabel: undefined,
      },
      hasRoomAssignment: false,
    })
  })

  it('roomName→propertyName(숙소명), roomType→type, roomNumber→num 매핑(룸메이트·숙박일정은 빈 값)', () => {
    expect(
      mapTodayAssignedRoom({
        roomType: '스탠다드',
        roomNumber: '1203',
        roomName: '그랜드호텔',
        assignmentStatus: 'CP',
      })
    ).toEqual({
      roomInfo: {
        propertyName: '그랜드호텔',
        type: '스탠다드',
        num: '1203',
        mate: [],
        stayScheduleLabel: undefined,
      },
      hasRoomAssignment: true,
    })
  })

  it('roomType 비면 type 기본값 "객실"', () => {
    expect(mapTodayAssignedRoom({ roomNumber: '1203' }).roomInfo.type).toBe('객실')
  })
})
