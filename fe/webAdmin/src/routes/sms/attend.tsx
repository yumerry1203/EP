import { createFileRoute } from '@tanstack/react-router'

import { Button } from '@/shared/ui/button'
import { MobileWebviewLayout } from '@/widgets/layout/MobileWebviewLayout'

/**
 *  참가 선택시
 */
const SmsAttendPage = () => {
  return (
    <MobileWebviewLayout>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center bg-[url(/images/common/bg_gradient.svg)] bg-top bg-no-repeat">
        <img src="/images/common/img_applause.svg" alt="박수" />
        <div className="text-m-1 text-center mt-4">
          모꼬지와<br />
          <span className="text-primary">여행을 함께</span> 하세요!
        </div>
        <p className="text-m-8 mt-4">행사 필수 안내사항은 앱 다운로드 후<br />
        확인 가능합니다.</p>
        <Button 
          variant="default" 
          size="lg" 
          className="mt-[60px] w-full">
          Download App
        </Button>
        <div className="text-m-11 text-gray-2 mt-6">
          서비스 신청은 <span className="text-gray-3">웹(PC) 어드민</span>에서 진행해 주세요.
        </div>
      </div>
    </MobileWebviewLayout>
  )
}
SmsAttendPage.displayName = 'SmsAttendPage'

export const Route = createFileRoute('/sms/attend')({
  component: SmsAttendPage,
})
