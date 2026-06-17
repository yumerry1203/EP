import { createFileRoute } from '@tanstack/react-router'

import termsDocument from '@/routes/terms/data/termsOfService.json'
import { MobileWebviewLayout } from '@/widgets/layout/MobileWebviewLayout'
/**
 * 약관 보기 
 */
const SmsTermsPage = () => {
  return (
    <MobileWebviewLayout
      header="개인정보 수집 및 이용동의"
    >
      <div className="space-y-4 p-6">
        <p className="text-m-8">
        {termsDocument.chapters.map((chapter) => (
          <section key={chapter.title} className="flex flex-col gap-6">
            <h2 className="text-m-6">
              {chapter.title}
            </h2>
            {chapter.articles.map((article) => (
              <div key={article.id} className="flex flex-col gap-0">
                <h3 className="text-m-6">
                  {article.title}
                </h3>
                {article.content.map((paragraph, index) => (
                  <p
                    key={`${article.id}-${index}`}
                    className="whitespace-pre-wrap "
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            ))}
          </section>
        ))}
        </p>
      </div>
    </MobileWebviewLayout>
  )
}
SmsTermsPage.displayName = 'SmsTermsPage'

export const Route = createFileRoute('/sms/terms')({
  component: SmsTermsPage,
})
