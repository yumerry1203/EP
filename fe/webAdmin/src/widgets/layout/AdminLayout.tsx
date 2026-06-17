import { Outlet } from '@tanstack/react-router'

import { Header } from '../header/Header'
import { Sidebar } from '../sidebar/Sidebar'

/**
 * 어드민 레이아웃
 * Header + Sidebar + Content + Footer
 * 공통코드: app/providers의 CommonCodeProvider에서 앱 전체 Provide
 */
export const AdminLayout = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-fit min-h-0 items-stretch">
        <Sidebar />
        <main className="flex min-h-0 flex-1 flex-col">
          <Header />
          <div className="min-h-0 flex-1 overflow-y-auto py-20">
            <div className="mx-auto w-full max-w-[1320px] min-h-full px-5">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
AdminLayout.displayName = "AdminLayout"

