/**
 * shared/ui primitive 접근성(axe) 상시 회귀 가드 (jsdom + jest-axe, 컴포넌트 레벨)
 *
 * - primitive 가 올바른 사용법(필요 시 aria-label)으로 렌더될 때 axe 위반 0 을 보장.
 * - 페이지 레벨(라우트+Provider) a11y 는 `@axe-core/playwright` 별도 — 여기는 컴포넌트 단위.
 * - primitive 추가 시 이 목록에 한 줄 더해 자동 검증.
 */
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import type { ReactElement } from 'react'

import { Badge } from './badge'
import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import { Checkbox } from './checkbox'
import { Input } from './input'
import { Progress } from './progress'
import { Switch } from './switch'
import { Textarea } from './textarea'

const CASES: { name: string; el: ReactElement }[] = [
  { name: 'Button', el: <Button>저장</Button> },
  { name: 'Badge', el: <Badge>상태</Badge> },
  { name: 'Checkbox', el: <Checkbox aria-label="동의" /> },
  { name: 'Switch', el: <Switch aria-label="알림" /> },
  { name: 'Input', el: <Input aria-label="이메일" placeholder="이메일" /> },
  { name: 'Textarea', el: <Textarea aria-label="내용" /> },
  // progressbar role 은 접근가능한 이름 필수 — 사용처는 aria-label 부여 (OrgnzProgressModal 선례)
  { name: 'Progress', el: <Progress value={50} aria-label="진행률" /> },
  {
    name: 'Card',
    el: (
      <Card>
        <CardHeader>
          <CardTitle>제목</CardTitle>
        </CardHeader>
        <CardContent>내용</CardContent>
      </Card>
    ),
  },
]

describe('shared/ui a11y (axe)', () => {
  it.each(CASES)('$name — axe 위반 없음', async ({ el }) => {
    const { container } = render(el)
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })
})
