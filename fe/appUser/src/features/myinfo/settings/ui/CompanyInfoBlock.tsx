import { View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { Text } from '@/shared/ui/text'
const companyInfoLines = {
  title: '상호 (주)핀게이트',
  content: [
    '사업자명 주식회사 핀게이트',
    '대표자 한형규 | 사업자 등록번호 349-81-0273',
    '주소 서울특별시 중구 칠패로 28, 3층 (주)핀게이트',
    '개인정보 보호 책임자 한형규',
    '이메일 withus@fingate.kr',
    '전화번호 070-7954-2241',
  ],
  footer: '© FINGATE Corp.',
}

const renderCompanyContentLine = (line: string) => {
  const [left, right] = line.split('|')
  if (!right) return line

  return (
    <>
      {left.trimEnd()}
      <Text variant="m-11" className="text-input">{' | '}</Text>
      {right.trimStart()}
    </>
  )
}

export const CompanyInfoBlock = () => {
  const { sw } = useDesignScale()

  return (
    <View style={{ paddingBottom: sw(60), paddingTop: sw(40) }} className="bg-muted">
      <Text style={{ marginBottom: sw(12) }} variant="m-9" className="text-gray-3">
        {companyInfoLines.title}
      </Text>
      {companyInfoLines.content.map((line) => (
        <Text key={line} variant="m-11" className="text-gray-2">
          {renderCompanyContentLine(line)}
        </Text>
      ))}
      <Text style={{ marginTop: sw(12) }} variant="m-10" className="text-gray-2">
        {companyInfoLines.footer}
      </Text>
    </View>
  )
}

CompanyInfoBlock.displayName = 'CompanyInfoBlock'
