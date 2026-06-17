import type { ClientSelectItem } from '@/shared/stores/authFlowStore'

/**
 * 초대된 조직(수락/거절 대상) 판별.
 * - `inviteStatus === 'W'`(초대대기) 이면서
 * - 아직 가입(활성 구성원)된 조직이 아닐 때만 초대로 본다.
 *
 * 서버 응답상 이미 활성 구성원(`membershipStatus === 'A'`)인데도 `inviteStatus === 'W'`
 * 가 남아 오는 경우가 있어(예: 본인 기본 조직), 이때는 가입 조직(바로가기)으로 분류한다.
 */
export const isInvitedClientSelectItem = (item: ClientSelectItem) =>
  item.inviteStatus === 'W' && item.membershipStatus !== 'A'

export const partitionClientSelectList = (clientSelectList: ClientSelectItem[]) => {
  const joinedOrgs: ClientSelectItem[] = []
  const invitedOrgs: ClientSelectItem[] = []

  for (const item of clientSelectList) {
    if (isInvitedClientSelectItem(item)) invitedOrgs.push(item)
    else joinedOrgs.push(item)
  }

  return { joinedOrgs, invitedOrgs }
}

export const removeClientSelectItem = (
  clientSelectList: ClientSelectItem[],
  userClientNo: number,
) => clientSelectList.filter((client) => client.userClientNo !== userClientNo)
