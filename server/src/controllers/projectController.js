// 프로젝트 요청 처리. 로그인한 사용자 번호는 requireAuth 미들웨어가 넣어준 req.userId 를 쓴다.
import * as projectService from '../services/projectService.js';

export async function list(req, res) {
  const data = await projectService.listProjects(req.userId);
  res.json({ message: 'ok', data });
}

export async function create(req, res) {
  const data = await projectService.createProject(req.userId, req.body.name);
  res.status(201).json({ message: '프로젝트 생성', data });
}
