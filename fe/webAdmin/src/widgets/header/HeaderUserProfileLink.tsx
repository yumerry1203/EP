import { Link } from '@tanstack/react-router'

/** 헤더 마이페이지 링크 */
export const HeaderUserProfileLink = () => (
  <Link to="/mypage/userinfo" className="flex items-center gap-2 px-0">
    <div className="flex items-center justify-center w-7 h-7 rounded-full">
      <img
        className="w-5 h-5"
        src="/images/icons/icon_user.svg"
        alt=""
        aria-hidden="true"
      />
    </div>
    <span className="text-body-1 text-gray-3">마이페이지</span>
  </Link>
)
