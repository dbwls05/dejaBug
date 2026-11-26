// 로그인 상태(토큰, 닉네임)를 localStorage 에 저장하고 꺼내 쓰는 함수들.
// 리액트 버전의 AuthContext 와 같은 역할이지만, 상태를 메모리에 들고 있지 않고
// 필요할 때마다 localStorage 를 그대로 읽고 쓴다.
// 로그인 중이면 JWT 토큰 문자열을, 아니면 null 을 돌려준다. 다른 js 파일들은
// 이 함수의 결과(있다/없다)로 "로그인 모드"인지 "게스트 모드"인지를 판단한다.
export function getToken() {
  return localStorage.getItem('token')
}

export function getNickname() {
  return localStorage.getItem('nickname')
}

// token 이 있으면 true. 조건문에서 getToken() 대신 의미를 더 분명히 쓰고 싶을 때 사용
export function isLoggedIn() {
  return !!getToken()
}

// 로그인/회원가입 성공 응답(data = { token, nickname })을 받아서 저장한다.
// 이후의 모든 API 요청은 request() 가 이 토큰을 자동으로 읽어서 같이 보낸다.
export function saveLogin(data) {
  localStorage.setItem('token', data.token)
  localStorage.setItem('nickname', data.nickname)
}

// 로그아웃: 토큰/닉네임을 지우면 그 즉시 "게스트 모드"로 돌아간다
export function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('nickname')
}
