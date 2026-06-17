import IconArrowDown from '@assets/images/common/icon_arrow_down.svg'
import IconFingate from '@assets/images/common/icon_fingate.svg'
import { ScrollView, View } from 'react-native'

import type { TermsDocumentType } from '@/entities/terms/termsCode'
import { TermsHtmlView } from '@/entities/terms/ui/TermsHtmlView'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'
import { Text } from '@/shared/ui/text'

import { useTermsDocument } from '../useTermsDocument'
import { CompanyInfoBlock } from './CompanyInfoBlock'

interface TermsDocumentPageProps {
  documentType: TermsDocumentType
  /** 상단 FINGATE 로고 + 제목 표시 (개인정보 처리방침) */
  showLogo?: boolean
  /** 하단 사업자 정보 블록 표시 (개인정보 처리방침) */
  showCompanyInfo?: boolean
}

/** "2026-01-01" + "v1" → "현행시행일자 : 2026년 01월 01일 [v1]" (시행일 없으면 버전만) */
const formatEffectiveLabel = (version: string, effectiveDate: string | null) => {
  if (!effectiveDate) return `현행 버전 [${version}]`
  const [year, month, day] = effectiveDate.split('-')
  return `현행시행일자 : ${year}년 ${month}월 ${day}일 [${version}]`
}

interface VersionBoxProps {
  label: string
}

/**
 * 현행 버전 표시 박스 (display-only). Figma 는 드롭다운이나 약관 히스토리 API 부재로 1차는 비활성.
 * @todo (히스토리 API) 과거 버전 목록 + getTermsDetail 연동 시 드롭다운 활성화
 */
const VersionBox = ({ label }: VersionBoxProps) => (
  <View className="h-14 flex-row items-center justify-between rounded-md border border-input px-4">
    <Text variant="m-9" className="flex-1 text-gray-3" numberOfLines={1}>
      {label}
    </Text>
    <IconArrowDown width={20} height={20} />
  </View>
)

VersionBox.displayName = 'VersionBox'

/**
 * 약관 문서 공용 페이지 (이용약관 / 개인정보 처리방침 공유 레이아웃).
 * 버전 박스 + 본문(TermsHtmlView) 을 기본으로, 개인정보는 로고·제목·사업자정보를 추가 표시.
 */
export const TermsDocumentPage = ({
  documentType,
  showLogo = false,
  showCompanyInfo = false,
}: TermsDocumentPageProps) => {
  const { document: doc, isLoading } = useTermsDocument(documentType)

  if (isLoading || !doc) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <LoadingSpinner />
      </View>
    )
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: showCompanyInfo ? 0 : 24 }}
    >
      <View className="px-6 pt-4">
        {showLogo ? (
          <View className="mb-6">
            <IconFingate width={130} height={28} />
            <Text variant="title-3" className="mt-6 text-foreground">
              {doc.title}
            </Text>
          </View>
        ) : null}

        <VersionBox label={formatEffectiveLabel(doc.version, doc.effectiveDate)} />

        <TermsHtmlView htmlContent={doc.contentHtml} autoHeight className="mt-6" />
      </View>

      {showCompanyInfo ? (
        <View className="bg-muted px-6">
          <CompanyInfoBlock />
        </View>
      ) : null}
    </ScrollView>
  )
}

TermsDocumentPage.displayName = 'TermsDocumentPage'
