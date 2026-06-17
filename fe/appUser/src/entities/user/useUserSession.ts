import { useQuery } from '@tanstack/react-query'

import { userContextQueryOptions } from './queryOptions'

/**
 * 현재 사용자 식별 정보 (`userName`, `userClientNo`, `userCode`)
 * userContextQueryOptions select 만 캡슐화.
 */
export const useUserSession = () =>
  useQuery({
    ...userContextQueryOptions,
    select: (ctx) => ({
      userName: ctx.currentUser.userName,
      userClientNo: ctx.currentUser.userClientNo,
      userCode: ctx.currentUser.userCode,
    }),
  })
