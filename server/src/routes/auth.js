// /api/auth 주소와 컨트롤러를 연결한다.
import { Router } from 'express';
import * as authController from '../controllers/authController.js';

const router = Router();
router.post('/register', authController.register);
router.post('/login', authController.login);

export default router;
