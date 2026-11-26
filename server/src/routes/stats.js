// /api/stats 주소와 컨트롤러를 연결한다. 로그인이 필요하다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as statsController from '../controllers/statsController.js';

const router = Router();
// 라우트가 하나뿐이라 router.use() 대신 이 라우트에만 직접 requireAuth 를 끼워 넣었다
router.get('/', requireAuth, statsController.get);

export default router;
