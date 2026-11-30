// 서버 API 를 부르는 fetch 래퍼. 모든 API 호출은 이 파일의 request 를 거친다.
import { API_URL } from './config.js'

// path 는 '/records' 처럼 /api 뒤에 오는 부분만 넘기면 된다 (API_URL 이 앞에 붙는다).
// body 는 객체 그대로 넘기면 알아서 JSON 문자열로 바꿔서 보낸다.
export async function request(path, { method = 'GET', body } = {}) {
  // 로그인 중이면 localStorage 에 저장해 둔 토큰을 매 요청마다 자동으로 실어 보낸다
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
