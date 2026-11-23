// /api/records 주소와 컨트롤러를 연결한다. 전부 로그인이 필요하다.
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as recordController from '../controllers/recordController.js';

const router = Router();
router.use(requireAuth);

router.get('/', recordController.list); // ?q=키워드&tag=태그
router.post('/', recordController.create);
router.get('/:id', recordController.get);
router.put('/:id', recordController.update);
router.delete('/:id', recordController.remove);
router.post('/:id/encounters', recordController.addEncounter);

export default router;
