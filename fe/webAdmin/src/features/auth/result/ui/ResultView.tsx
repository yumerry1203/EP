import { QRCodeSVG } from 'qrcode.react'
import type { ReactNode } from 'react'

import { Button } from '@/shared/ui/button'

import { type ResultVariant, resultVariants } from '../resultVariants'
import { AuthResultIllustration } from './AuthResultIllustration'

interface ResultViewProps {
  variant: ResultVariant
  /** buttonText가 있을 때만 사용 — 라우트에서 access=로그아웃, 그 외=홈 이동 등 주입 */
  onPrimaryAction: () => void
}

/** QR 코드 + 앱 다운로드 안내 카드 */
const AppDownloadQrCard = ({ qrText, qrUrl }: { qrText: ReactNode; qrUrl: string }) => (
  <div className="relative flex flex-col items-center w-full bg-disabled p-12 mt-[60px] rounded-xl">
    <div
      className="
        text-body-4 text-gray-3 py-2 px-[13px] border border-primary bg-primary-10
        rounded-full absolute -top-[18px]
        after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:content-['']
        after:border-l-[8px] after:border-l-transparent
        after:border-r-[8px] after:border-r-transparent
        after:border-t-[10px] after:border-t-primary after:z-[1]
        before:absolute before:top-full before:left-1/2 before:-translate-x-1/2 before:content-['']
        before:border-l-[7px] before:border-l-transparent
        before:border-r-[7px] before:border-r-transparent
        before:border-t-[9px] before:border-t-primary-10 before:z-[2]
      "
    >
      QR 코드 스캔 시, 앱 다운로드 화면으로 이동해요.
    </div>
    <div className="bg-white w-[120px] h-[120px] border border-input rounded-xl flex items-center justify-center p-2">
      <QRCodeSVG value={qrUrl} size={80} level="M" />
    </div>
    <p className="text-body-4 text-gray-3 text-center mt-6">{qrText}</p>
  </div>
)

/** O variant 전용 — 서비스 신청 단계 안내 */
const ServiceApplicationSteps = () => (
  <div className="w-full mt-10 p-8 rounded-xl bg-primary-10 text-body-1">
    <ol className="flex flex-col gap-5">
      <li className="flex items-center">
        <span className="flex items-center justify-center w-8 h-8 bg-primary-60 text-white text-body-1 rounded-full mr-4">
          1
        </span>
        서비스 신청 접수
      </li>
      <li className="flex items-center">
        <span className="flex items-center justify-center w-8 h-8 bg-primary-80 text-white text-body-1 rounded-full mr-4">
          2
        </span>
        운영자 검토
        <span className="text-body-5 text-gray-2 ml-2">(영업일 기준 1-2일 소요)</span>
      </li>
      <li className="flex items-center">
        <span className="flex items-center justify-center w-8 h-8 bg-primary text-white text-body-1 rounded-full mr-4">
          3
        </span>
        이용 권한 부여
        <span className="text-body-5 text-gray-2 ml-2">(승인완료 후 이메일 안내)</span>
      </li>
    </ol>
  </div>
)

export const ResultView = ({ variant, onPrimaryAction }: ResultViewProps) => {
  const v = resultVariants[variant]

  /** O variant이고 QR URL이 없으면 단계 안내, 나머지는 QR 앱 다운로드 카드 */
  const showQrCard = variant !== 'O' || !!v.qrUrl

  return (
    <div className="relative flex justify-center items-center w-full h-full bg-[url(/images/common/bg_gradient.svg)] bg-top bg-no-repeat bg-contain">
      <div className="relative z-10 flex flex-col items-center w-[416px] py-20">
        <AuthResultIllustration illustrationKey={variant} media={v.media} />
        <h1 className="text-title-1 mt-10 text-center">{v.title}</h1>
        <div className="text-body-2 text-gray-3 mt-6 text-center">{v.description}</div>

        {v.buttonText && (
          <Button
            type="button"
            variant={variant === 'access' ? 'common' : 'default'}
            size="lg"
            className="w-full mt-6"
            onClick={onPrimaryAction}
          >
            {v.buttonText}
          </Button>
        )}

        {showQrCard ? (
          v.qrText ? (
            <AppDownloadQrCard qrText={v.qrText} qrUrl={v.qrUrl ?? ''} />
          ) : null
        ) : (
          <ServiceApplicationSteps />
        )}
      </div>
    </div>
  )
}

ResultView.displayName = 'ResultView'
