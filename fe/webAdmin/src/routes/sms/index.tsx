import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import {
  type SmsTermsAgreementState,
  smsTermsAllAccepted,
  smsTermsInitialState,
} from '@/features/sms/smsTermsAgreementState'
import { SmsTermsAgreement } from '@/features/sms/ui/SmsTermsAgreement'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Button } from '@/shared/ui/button'
import { MobileWebviewLayout } from '@/widgets/layout/MobileWebviewLayout'

/**
 * 초대장(참가/불참 선택)
 * - 이미지/실제 API 연동은 이후 작업
 */
const SmsInvitePage = () => {
  const router = useRouter()
  const [terms, setTerms] = useState<SmsTermsAgreementState>(() => smsTermsInitialState)
  const [deferAnswerOpen, setDeferAnswerOpen] = useState(false)
  const data = {
    title: '2025 제주 썸머 페스티벌',
    startDate: '2025년 1월 1일 (월요일)',
    endDate: '2025년 2월 1일 (월요일)',
    place: '제주 자갈치시장',
    name: '홍길동'
  }
  return (
    <>
      <MobileWebviewLayout
        header="초대장 도착"
        cancelText="불참할게요"
        confirmText="참가할게요"
        confirmDisabled={!smsTermsAllAccepted(terms)}
        onConfirm={() => {
          router.navigate({ to: '/sms/attend' })
        }}   
        onCancel={() => {
          router.navigate({ to: '/sms/decline' })
        }}
      >
        <div className="px-6 pt-10 pb-[60px] bg-[url(/images/common/bg_gradient.svg)] bg-top bg-no-repeat">
          <div className="flex w-full flex-col items-center">
            <img src="/images/common/icon_invitation.svg" alt="초대장" />
            <div className="text-m-1 text-center mt-4">
              홍길동님을 위한<br />
              <span className="text-primary">초대장이 도착</span>했습니다.
            </div>

            <div className="p-6 bg-disabled w-full mt-8 rounded-lg">
              <div className="text-m-4 border-b pb-3 border-input">{data.title}</div>
              <div className="w-full h- 1 bg-input mt-3 mb-5"></div>
              <div className="flex flex-col gap-3 text-m-7">
                <div className="flex justify-between items-start">
                  <div className="flex gap-2 items-center min-w-20">
                    <img src="/images/icons/icon_clock_circle.svg" alt="시간" className="w-6 h-6" />
                    <div className="text-gray-2">시간</div>
                  </div>
                  <div className="flex justify-end flex-wrap">
                    <div className="text-right">{data.startDate}</div>
                    <div className="text-right">&nbsp;~&nbsp;{data.endDate}</div>
                  </div>     
                </div>
                <div className="flex justify-between items-start">
                  <div className="flex gap-2 items-center">
                    <img src="/images/icons/icon_place_circle.svg" alt="장소" className="w-6 h-6" />
                    <div className="text-gray-2">장소</div>
                  </div>
                  <div>{data.place}</div>
                </div>
                <div className="flex justify-between items-start">
                  <div className="flex gap-2 items-center">
                    <img src="/images/icons/icon_people_circle.svg" alt="사용자" className="w-6 h-6" />
                    <div className="text-gray-2">이름</div>
                  </div>
                  <div>{data.name}</div>
                </div>            
              </div>
            </div>

            <div className="mt-8 w-full self-stretch">
              <SmsTermsAgreement value={terms} onChange={setTerms} />
            </div>

            <Button
              variant="ghost"
              type="button"
              className="mt-12 w-full cursor-pointer text-center text-body-4 text-gray-2 underline underline-offset-2"
              onClick={() => {
                setDeferAnswerOpen(true)
              }}
            >
              26년 1월 1일까지 생각해보고 답할게요
            </Button>
          </div>
        </div>
      </MobileWebviewLayout>

      <AlertDialog open={deferAnswerOpen} onOpenChange={setDeferAnswerOpen}>
        <AlertDialogContent className="w-[min(100%-2rem,400px)] gap-6 px-5 pb-5 pt-6 max-w-[600px]">
          <AlertDialogHeader className="gap-2">
            <AlertDialogTitle className="text-m-4">
              나중에 답변주셔도 돼요.
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-m-5 text-gray-3">
              행사마감일(26년 1월 1일) 전까지
              <br />
              참가 여부를 다시 선택할 수 있어요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction
              className="h-12 w-full rounded-md text-body-3"
              onClick={() => {
                setDeferAnswerOpen(false)
              }}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
SmsInvitePage.displayName = 'SmsInvitePage'

export const Route = createFileRoute('/sms/')({
  component: SmsInvitePage,
})
