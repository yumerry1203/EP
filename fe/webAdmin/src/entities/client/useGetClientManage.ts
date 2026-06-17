import { getClient } from '@repo/api/client-manage'
import { useQuery } from '@tanstack/react-query'
export const CLIENT_MANAGE_DETAIL_QUERY_KEY = (clientNo: number | undefined) =>
  ['clientManage', 'detail', clientNo] as const

/** POST /client/getClient — 응답은 명세 ClientVO (`Client`) */
export const useGetClientManage = (clientNo: number | undefined) => {
  return useQuery({
    queryKey: CLIENT_MANAGE_DETAIL_QUERY_KEY(clientNo),
    queryFn: () => {
      if (!clientNo) return Promise.reject(new Error('회사 정보가 없습니다.'))
      return getClient(clientNo)
    },
    enabled: !!clientNo,
  })
}
