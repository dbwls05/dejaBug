// /api/projects 주소와 컨트롤러를 연결한다. 전부 로그인이 필요하다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as projectController from '../controllers/projectController.js';

const router = Router();
router.use(requireAuth); // 이 라우터의 모든 요청은 먼저 로그인 검사를 거친다

router.get('/', projectController.list); // 내 프로젝트 목록
router.post('/', projectController.create); // 새 프로젝트 만들기
router.delete('/:id', projectController.remove); // 프로젝트 삭제 (소속 기록은 미분류로 남는다)

export default router;
