import type { TermsDocumentType } from './termsCode'

export const TERMS_DOCUMENT_QUERY_KEY_BASE = ['terms', 'document'] as const

export const termsDocumentQueryKey = (type: TermsDocumentType) =>
  [...TERMS_DOCUMENT_QUERY_KEY_BASE, type] as const
