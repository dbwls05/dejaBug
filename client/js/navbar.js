// 모든 페이지에 공통으로 보이는 상단 메뉴. 로그인 안 했어도(게스트) 둘러볼 수 있다.
// 각 페이지는 <div id="navbar"></div> 를 두고 이 함수를 호출하기만 하면 된다.
import { getToken, getNickname, logout } from './auth.js'

export function renderNavbar() {
  const el = document.getElementById('navbar')
  if (!el) return

  const token = getToken()
  // records/ 폴더 안(한 단계 깊은 페이지)에서는 루트 페이지로 가려면 ../ 가 필요하다
  const base = window.location.pathname.includes('/records/') ? '../' : ''

  el.innerHTML = `
    <nav class="db-navbar">
      <div class="db-navbar-left">
        <a href="${base}index.html" class="db-brand">🐞 DejaBug</a>
        <a href="${base}records/new.html" class="db-nav-link">새 기록</a>
        ${token ? `<a href="${base}stats.html" class="db-nav-link">통계</a>` : ''}
      </div>
      <div class="db-navbar-right">
        ${token
          ? '<span id="nav-nickname"></span><button type="button" class="db-btn db-btn-outline db-btn-sm" id="logout-btn">로그아웃</button>'
          : `<span>게스트 모드</span><a href="${base}login.html" class="db-btn db-btn-primary db-btn-sm">로그인 / 회원가입</a>`}
      </div>
    </nav>
  `

  if (token) {
    // 닉네임은 textContent 로 넣어서 혹시 모를 특수문자가 HTML 로 해석되지 않게 한다
    document.getElementById('nav-nickname').textContent = `${getNickname()}님`
    document.getElementById('logout-btn').addEventListener('click', () => {
      logout()
      window.location.href = `${base}login.html`
    })
  }
}
