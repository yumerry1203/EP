import { useQuery } from '@tanstack/react-query'

import { getLocalTermsDocument } from '@/entities/terms/localTermsDocument'
import { termsDocumentQueryKey } from '@/entities/terms/queryKeys'
import type { TermsDocumentType } from '@/entities/terms/termsCode'

/**
 * 설정 화면용 약관 문서 조회 훅.
 *
 * @todo (API 전환) 백엔드 약관 screenCode/termsCode 확정 후 queryFn 을
 *   `getTermsList(screenCode, true)` + termsCode 매칭 + 정규화로 교체한다.
 *   현재는 로컬 정적 문서(getLocalTermsDocument)를 반환한다 (심사용 1차).
 */
export const useTermsDocument = (type: TermsDocumentType) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: termsDocumentQueryKey(type),
    queryFn: () => getLocalTermsDocument(type),
    staleTime: Infinity,
  })

  return { document: data ?? null, isLoading, isError }
}
