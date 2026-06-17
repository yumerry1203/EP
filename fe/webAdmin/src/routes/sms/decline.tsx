import { createFileRoute } from '@tanstack/react-router'

import { MobileWebviewLayout } from '@/widgets/layout/MobileWebviewLayout'

/**
 *  불참 선택시
 */
const SmsDeclinePage = () => {
  return (
    <MobileWebviewLayout
      confirmText="확인"
      onConfirm={() => {
        
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center bg-[url(/images/common/bg_gradient.svg)] bg-top bg-no-repeat">
        <img src="/images/common/img_sad.svg"/>
        <div className="text-m-1 text-center mt-4">
          불참 등록이 완료되었어요<br />
          다음에 <span className="text-primary">꼭 함께해요!</span>
        </div>        
        <div className="flex items-center gap-4 justify-center bg-muted w-full p-6 mt-[60px] rounded-lg">
          <img src="/images/icons/icon_clock_color.svg"/>
          <div className="text-m-4">
            <span className="text-danger">1월 1일(월) 23:59</span>까지 <br />
            앱에서 참석 여부 변경 가능
          </div>
        </div>
      </div>
    </MobileWebviewLayout>
  )
}
SmsDeclinePage.displayName = 'SmsDeclinePage'

export const Route = createFileRoute('/sms/decline')({
  component: SmsDeclinePage,
})
