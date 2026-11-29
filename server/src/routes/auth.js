// /api/auth 주소와 컨트롤러를 연결한다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as authController from '../controllers/authController.js';

const router = Router();
// 회원가입/로그인은 아직 로그인 전이라 requireAuth 를 거치지 않는다 (당연히 로그인 안 돼 있으니까)
router.post('/register', authController.register);
router.post('/login', authController.login);
// 내 계정 조회와 탈퇴는 로그인이 필요하다
router.get('/me', requireAuth, authController.me);
router.delete('/me', requireAuth, authController.removeMe);

export default router;
