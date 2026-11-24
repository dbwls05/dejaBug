// 기록 목록 화면 (틀만). 검색/목록 불러오기·카드 렌더링은 다음 단계에서 붙인다.
import { renderNavbar } from './navbar.js'
import { getToken } from './auth.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
  guestNotice.innerHTML =
    '게스트 모드예요. 지금 보이는 기록은 이 브라우저에만 저장돼 있어요. <a href="login.html">로그인</a>하면 계정으로 옮겨서 다른 기기에서도 볼 수 있어요.'
}

// TODO: 검색/태그 필터, 서버 또는 게스트 기록 불러오기, 카드 렌더링
