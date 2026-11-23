// 모든 페이지에 공통으로 보이는 상단 메뉴. 로그인 안 했어도(게스트) 둘러볼 수 있다.
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Layout() {
  const { token, nickname, logout } = useAuth()

  return (
    <div>
      <nav className="db-navbar">
        <div className="db-navbar-left">
          <Link to="/" className="db-brand">🐞 DejaBug</Link>
          <Link to="/records/new" className="db-nav-link">새 기록</Link>
          {token && <Link to="/stats" className="db-nav-link">통계</Link>}
        </div>
        <div className="db-navbar-right">
          {token ? (
            <>
              <span>{nickname}님</span>
              <button className="db-btn db-btn-outline db-btn-sm" onClick={logout}>로그아웃</button>
            </>
          ) : (
            <>
              <span>게스트 모드</span>
              <Link to="/login" className="db-btn db-btn-primary db-btn-sm">로그인 / 회원가입</Link>
            </>
          )}
        </div>
      </nav>
      <Outlet />
    </div>
  )
}
