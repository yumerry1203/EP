import { Button } from '@/shared/ui/button'

interface HeaderLogoutButtonProps {
  onLogout: () => void
}

/** 헤더 로그아웃 버튼 */
export const HeaderLogoutButton = ({ onLogout }: HeaderLogoutButtonProps) => (
  <Button className="px-0" onClick={onLogout}>
    <span className="flex items-center gap-2 px-0">
      <div className="flex items-center justify-center w-7 h-7 rounded-full">
        <img
          className="w-5 h-5"
          src="/images/icons/icon_logout.svg"
          alt=""
          aria-hidden="true"
        />
      </div>
      <span className="text-body-1 text-gray-3">로그아웃</span>
    </span>
  </Button>
)
