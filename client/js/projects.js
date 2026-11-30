// 프로젝트 목록 조회/생성. 로그인했으면 서버(계정)의 프로젝트를, 안 했으면(게스트) 이 브라우저에 저장된 프로젝트를 쓴다.
// 게스트/서버 분기를 이 파일 안에 한 번만 써 두면, 기록 작성(record-new.js)·수정(record-edit.js)·
// 홈 화면(home.js) 이 전부 getToken() 을 신경 쓰지 않고 이 함수만 부르면 된다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { listGuestProjects, createGuestProject } from './guestStore.js'

export async function listProjects() {
  return getToken() ? request('/projects') : listGuestProjects()
}

export async function createProject(name) {
  return getToken() ? request('/projects', { method: 'POST', body: { name } }) : createGuestProject(name)
}
