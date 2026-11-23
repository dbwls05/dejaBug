// 서버 API 를 부르는 fetch 래퍼. 모든 API 호출은 이 파일의 request 를 거친다.
// API 주소는 client/.env 의 VITE_API_URL 에서 읽는다. (예: http://localhost:3000/api)
const API_URL = import.meta.env.VITE_API_URL

export async function request(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      // 로그인했다면 토큰을 함께 보낸다
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })

  const json = await res.json()
  // 실패 응답이면 서버가 준 message 로 에러를 던진다 (화면에서 catch 해서 보여준다)
  if (!res.ok) throw new Error(json.message)
  return json.data
}
