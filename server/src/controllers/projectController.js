// 프로젝트 요청 처리. 로그인한 사용자 번호는 requireAuth 미들웨어가 넣어준 req.userId 를 쓴다.
import * as projectService from '../services/projectService.js';

// GET /api/projects — 이름 순으로 내 프로젝트 전체 목록
export async function list(req, res) {
  const data = await projectService.listProjects(req.userId);
  res.json({ message: 'ok', data });
}

// POST /api/projects 의 body: { name } 만 받으면 된다
export async function create(req, res) {
  const data = await projectService.createProject(req.userId, req.body.name);
  res.status(201).json({ message: '프로젝트 생성', data });
}

// DELETE /api/projects/:id
export async function remove(req, res) {
  await projectService.deleteProject(req.userId, req.params.id);
  res.json({ message: '프로젝트 삭제', data: null });
}
