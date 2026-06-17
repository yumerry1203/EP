import { createFileRoute, Link } from '@tanstack/react-router'

import { UserInfo } from '@/features/mypage/ui/UserInfo'
import { mypageTabs } from '@/shared/config/menu-config'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
const UserInfoPage = () => {
  return (
    <div className="w-[416px] mx-auto pb-20">
      <Tabs value="userinfo">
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
          <UserInfo />
        </div>
      </Tabs>
    </div>
  )
}
UserInfoPage.displayName = 'UserInfoPage'

export const Route = createFileRoute('/_authenticated/mypage/userinfo')({
  component: UserInfoPage,
})
