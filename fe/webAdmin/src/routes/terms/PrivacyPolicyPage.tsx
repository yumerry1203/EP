import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { SelectBox, type SelectBoxItem } from '@/shared/components/combobox'

import termsDocument from './data/termsOfService.json'

const VERSION_ITEMS: readonly SelectBoxItem[] = [
  { value: 'v2.2', label: '현행시행일자 : 2026년 11월 11일 [v2.2]' },
  { value: 'v2.1', label: '2026년 10월 10일 [v2.1]' },
  { value: 'v2.0', label: '2026년 10월 10일 [v2.0]' },
  { value: 'v1.9', label: '2026년 09월 12일 [v1.9]' },
]

const Bar = () => (
  <div className="mx-2 inline-block h-3 w-px bg-input" aria-hidden />
)

const PrivacyPolicyPage = () => {
  const [version, setVersion] = useState(VERSION_ITEMS[0]!.value)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex flex-1 flex-col px-4 pb-12">
        <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col pt-20">
          <div className="border-b-2 border-gray-4 pb-6">
            <img src="/images/logo.svg" alt="moggoji logo" className="h-8"/>
            <div className="mt-6 flex items-end justify-between text-title-1">
              개인정보 처리방침
              <span className="text-body-2">KOR</span>
            </div>
          </div>
          <SelectBox
            id="terms-version-select"
            ariaLabel="약관 시행일자·버전 선택"
            items={VERSION_ITEMS}
            value={version}
            onChange={setVersion}
            width="w-full"
            className="mt-[60px]"
          />
          <div className="mt-10 flex flex-col gap-10 text-body-2">
            {termsDocument.chapters.map((chapter) => (
              <section key={chapter.title} className="flex flex-col gap-6">
                <h2 className="text-title-8">{chapter.title}</h2>
                {chapter.articles.map((article) => (
                  <div key={article.id} className="flex flex-col gap-0">
                    <h3 className="text-title-8">{article.title}</h3>
                    {article.content.map((paragraph, index) => (
                      <p key={`${article.id}-${index}`} className="whitespace-pre-wrap">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center text-body-5 text-gray-3">
            상호명 (주)핀게이트
            <Bar />
            대표자 한형규
            <Bar />
            사업자 등록번호 349-81-02732
            <Bar />
            주소 서울특별시 중구 칠패로 28, 3층 (주)핀게이트
            <Bar />
            개인정보 보호 책임자 한형규
            <Bar />
            이메일 withus@fingate.kr
            <Bar />
            전화번호 070-7954-2241
          </div>
        </div>
      </main>
      <footer className="shrink-0 bg-muted py-3.5 text-center text-body-6 text-gray-2">
        FINGATE @ 2023. All rights reserved.
      </footer>
    </div>
  )
}
PrivacyPolicyPage.displayName = 'PrivacyPolicyPage'

/**
 * 개인정보 처리방침 (인증 레이아웃 밖 · 사이드바/헤더 없음, 403/404와 동일한 전환)
 */
export const Route = createFileRoute('/terms/PrivacyPolicyPage')({
  component: PrivacyPolicyPage,
})
