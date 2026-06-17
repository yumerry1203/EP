import type { CommonCodeAllResponse } from '@repo/api/common-code'

const code = (codeId: string, codeName: string, sortOrder: number) => ({
  codeId,
  codeName,
  useYn: 'Y' as const,
  displayYn: 'Y' as const,
  sortOrder,
})

export const mockCommonCodeGroupedList: CommonCodeAllResponse = {
  EVENT_PROGRESS_STATUS: [
    code('P', '준비', 1),
    code('IP', '진행', 2),
    code('C', '완료', 3),
    code('X', '취소', 4),
  ],
  ROLE: [
    code('O', '총관리자', 1),
    code('R', '대표관리자', 2),
    code('A', '관리자', 3),
    code('U', '참가자', 4),
    code('P', '플랫폼', 5),
  ],
  MEMBERSHIP_STATUS: [
    code('A', '활성', 1),
    code('P', '가입대기', 2),
    code('E', '만료', 3),
    code('LR', '탈퇴신청', 4),
    code('L', '탈퇴', 5),
  ],
  PARTICIPATION_STATUS: [
    code('W', '대기', 1),
    code('P', '참가', 2),
    code('NP', '불참', 3),
    code('L', '나중에', 4),
  ],
  GENDER: [code('M', '남성', 1), code('F', '여성', 2)],
  SERVICE_STATUS: [
    code('W', '이용대기', 1),
    code('A', '이용중', 2),
    code('T', '이용종료', 3),
  ],
  SCHEDULE_TYPE: [code('MV', '이동', 1), code('ST', '체류', 2)],
  TRANSPORT_TYPE: [code('BUS', '버스', 1), code('AIR', '기차', 2)],
  EVENT_ROLE: [code('O', '운영자', 1), code('P', '참가자', 2)],
  ACCEPT_STATUS: [
    code('W', '대기', 1),
    code('A', '수락', 2),
    code('R', '거절', 3),
    code('E', '만료', 4),
  ],
  ROOM_ASSIGNMENT_STATUS: [
    code('N', '미배정', 1),
    code('T', '임시배정', 2),
    code('C', '배정완료', 3),
  ],
  TRANSPORT_ASSIGNMENT_STATUS: [
    code('BF', '배정 전', 1),
    code('IP', '배정중', 2),
    code('CP', '배정완료', 3),
  ],
  UNMASKING_REASON: [
    code('CS', '고객응대', 1),
    code('AUDIT', '내부감사', 2),
    code('LEGAL', '법적요청', 3),
  ],
}
