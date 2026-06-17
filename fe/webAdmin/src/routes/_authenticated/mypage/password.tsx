import { createFileRoute, Link } from '@tanstack/react-router'

import { useLogout } from '@/features/auth/logout/useLogout'
import { Password } from '@/features/mypage/ui/Password'
import { mypageTabs } from '@/shared/config/menu-config'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
const PasswordPage = () => {
  const logoutMutation = useLogout()

  return (
    <div className="w-[416px] mx-auto pb-20">
      <Tabs value="password">
        <TabsList>
          {mypageTabs.map((tab) => (
            <Link key={tab.value} to={tab.path as '/'} className="inline-flex w-full">
              <TabsTrigger value={tab.value} asChild>
                <span>{tab.label}</span>
              </TabsTrigger>
            </Link>
          ))}
        </TabsList>
        <div className="mt-10">
          <Password onLogout={() => logoutMutation.mutate()} />
        </div>
      </Tabs>
    </div>
  )
}
PasswordPage.displayName = 'PasswordPage'

export const Route = createFileRoute('/_authenticated/mypage/password')({
  component: PasswordPage,
})
