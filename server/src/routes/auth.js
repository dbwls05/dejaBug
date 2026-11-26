// /api/auth 주소와 컨트롤러를 연결한다.
import { Router } from 'express';
import * as authController from '../controllers/authController.js';

const router = Router();
// 회원가입/로그인은 아직 로그인 전이라 requireAuth 를 거치지 않는다 (당연히 로그인 안 돼 있으니까)
router.post('/register', authController.register);
router.post('/login', authController.login);

export default router;
