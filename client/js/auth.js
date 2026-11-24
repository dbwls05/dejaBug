// 로그인 상태(토큰, 닉네임)를 localStorage 에 저장하고 꺼내 쓰는 함수들.
// 리액트 버전의 AuthContext 와 같은 역할이지만, 상태를 메모리에 들고 있지 않고
// 필요할 때마다 localStorage 를 그대로 읽고 쓴다.
export function getToken() {
  return localStorage.getItem('token')
}

export function getNickname() {
  return localStorage.getItem('nickname')
}

export function isLoggedIn() {
  return !!getToken()
}

export function saveLogin(data) {
  localStorage.setItem('token', data.token)
  localStorage.setItem('nickname', data.nickname)
}

export function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('nickname')
}
