// /api/stats 주소와 컨트롤러를 연결한다. 로그인이 필요하다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as statsController from '../controllers/statsController.js';

const router = Router();
router.get('/', requireAuth, statsController.get);

export default router;
