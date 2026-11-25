// 프로젝트 목록 조회/생성. 로그인했으면 서버(계정)의 프로젝트를, 안 했으면(게스트) 이 브라우저에 저장된 프로젝트를 쓴다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { listGuestProjects, createGuestProject } from './guestStore.js'

export async function listProjects() {
  return getToken() ? request('/projects') : listGuestProjects()
}

export async function createProject(name) {
  return getToken() ? request('/projects', { method: 'POST', body: { name } }) : createGuestProject(name)
}
