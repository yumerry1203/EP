import { mapUserDetailToMemberEditForm } from './mapUserDetailToMemberEditForm'

describe('mapUserDetailToMemberEditForm', () => {
  it('UserDetailResponse 필드를 MemberEditFormData 로 매핑한다', () => {
    expect(
      mapUserDetailToMemberEditForm({
        userNo: 1,
        userClientNo: 100,
        userCode: 'S0000001',
        userName: '홍길동',
        email: 'hong@example.com',
        mobileNo: '01012345678',
        userRole: 'A',
        orgnzNo: 10,
        orgnzName: '개발팀',
        gender: 'M',
        officePosition: 'P01',
        officeDuty: 'D01',
        membershipStatus: 'A',
      })
    ).toEqual({
      email: 'hong@example.com',
      userName: '홍길동',
      mobileNo: '010-1234-5678',
      gender: 'M',
      userRole: 'A',
      orgnzName: '개발팀',
      officePosition: 'P01',
      officeDuty: 'D01',
    })
  })
})
