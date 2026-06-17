import { Fragment } from 'react'

import { cn } from '@/shared/lib/utils'

export type InfoCardHeaderItem = {
  icon: React.ReactNode
  title: string
  value: React.ReactNode
  /** 아이템 래퍼 className. 지정하면 기본 `'min-w-0 flex-1'`을 완전 대체한다. */
  className?: string
}

type InfoCardHeaderProps = {
  items: InfoCardHeaderItem[]
}

export const InfoCardHeader = ({ items }: InfoCardHeaderProps) => {
  if (items.length === 0) return null

  return (
    <div className="flex w-full min-w-0 items-stretch rounded-xl bg-muted px-8 py-5">
      {items.map((item, index) => (
        <Fragment key={`${item.title}-${index}`}>
          {index > 0 ? <div className="mx-10 w-px shrink-0 bg-input" aria-hidden /> : null}
          <div className={cn('flex min-h-0 items-start gap-3', item.className ?? 'min-w-0 flex-1')}>
            {item.icon}
            <div className="min-w-0 flex-1 flex flex-col items-start gap-1">
              <span className="w-full text-body-5 text-gray-2">{item.title}</span>
              <span className="w-full break-words text-body-2">{item.value}</span>
            </div>
          </div>
        </Fragment>
      ))}
    </div>
  )
}

InfoCardHeader.displayName = 'InfoCardHeader'
