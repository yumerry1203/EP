/**
 * 인증 전용 헤더 컴포넌트 (로그인/회원가입 페이지용)
 */
import { Link } from "@tanstack/react-router"
export const AuthHeader = () => {
  return (
    <header className="w-full px-[60px] py-3 border-b border-input">
      <Link to="/">
        <img
          src="/images/logo.svg"
          alt="logo"
          width="75"
          height="28"
          fetchPriority="high"
        />
      </Link>
    </header>
  )
}
AuthHeader.displayName = "AuthHeader"

