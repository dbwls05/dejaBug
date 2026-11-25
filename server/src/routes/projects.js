// /api/projects 주소와 컨트롤러를 연결한다. 전부 로그인이 필요하다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as projectController from '../controllers/projectController.js';

const router = Router();
router.use(requireAuth);

router.get('/', projectController.list);
router.post('/', projectController.create);

export default router;
