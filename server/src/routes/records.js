// /api/records 주소와 컨트롤러를 연결한다.
// 예전에는 router.use(requireAuth) 로 "전부 로그인 필요"였지만, 커뮤니티 기능이 생기면서
// 게스트도 전체공개 기록을 볼 수 있어야 해서 라우트마다 인증 방식을 따로 지정한다.
//   - optionalAuth : 로그인 안 해도 통과 (게스트면 req.userId 가 없음) → 목록(홈 피드), 상세 조회
//   - requireAuth  : 로그인 필수 (없으면 401) → 내 기록 목록, 작성, 수정, 삭제, 또 만났다, 비슷한 기록 추천
// 라우트 정의 형식: router.메서드(주소, 미들웨어, 컨트롤러) — 미들웨어가 먼저 실행되고, 통과하면 컨트롤러가 실행된다.
import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import * as recordController from '../controllers/recordController.js';

const router = Router();

// 홈 피드: 내 기록 + 다른 사용자의 전체공개 기록 (게스트는 전체공개 기록만)
// 쿼리스트링: ?q=키워드&tag=태그&tech=기술스택&project=&type=&resolved=
router.get('/', optionalAuth, recordController.list);
router.post('/', requireAuth, recordController.create); // 새 기록 생성 (게스트 기록은 서버가 아니라 브라우저에 저장되므로 로그인 필수)
// "/mine", "/similar" 는 반드시 "/:id" 보다 먼저 등록해야 한다.
// express 는 등록된 순서대로 주소를 비교하는데, "/:id" 는 어떤 글자든 다 받아들이기 때문에
// 순서가 바뀌면 /records/mine 요청이 "id 가 'mine' 인 기록 상세 조회"로 잘못 처리된다.
router.get('/mine', requireAuth, recordController.listMine); // 내 기록만 (공개/비공개 모두) — 내 기록 페이지
router.get('/similar', requireAuth, recordController.similar); // 작성 중 비슷한 내 과거 기록 추천
router.get('/:id', optionalAuth, recordController.get); // 기록 상세 (본인 기록 또는 전체공개 기록만, 그 외는 404)
router.put('/:id', requireAuth, recordController.update); // 기록 전체 수정 (바뀐 값만이 아니라 폼 전체를 다시 보냄, 본인 기록만)
router.delete('/:id', requireAuth, recordController.remove); // 기록 삭제 (본인 기록만)
router.post('/:id/encounters', requireAuth, recordController.addEncounter); // "또 만났다" 한 번 추가 (본인 기록만)

export default router;
