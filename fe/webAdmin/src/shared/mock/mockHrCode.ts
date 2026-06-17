import type { HrCodeListsResponse } from '@repo/api/hr-code'

const position = (codeId: string, codeName: string, sortOrder: number) => ({
  codeId,
  codeName,
  sortOrder,
  useYn: 'Y' as const,
  displayYn: 'Y' as const,
})

export const mockHrCodeLists: HrCodeListsResponse = {
  positionList: [
    position('STAFF', '사원', 1),
    position('SENIOR', '대리', 2),
    position('LEAD', '과장', 3),
    position('MANAGER', '차장', 4),
    position('DIRECTOR', '부장', 5),
    position('EXEC', '임원', 6),
  ],
  dutyList: [
    position('MEMBER', '팀원', 1),
    position('TEAM_LEAD', '팀장', 2),
    position('PART_HEAD', '파트장', 3),
    position('DEPT_HEAD', '본부장', 4),
    position('CEO', '대표', 5),
  ],
}
