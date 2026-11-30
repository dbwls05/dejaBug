// 에러 기록 요청 처리. 로그인한 사용자 번호는 requireAuth/optionalAuth 미들웨어가 넣어준 req.userId 를 쓴다.
// (optionalAuth 를 거친 게스트 요청이면 req.userId 가 undefined 다)
import * as recordService from '../services/recordService.js';

// GET /api/records?q=&tag=&tech=&project=&type=&resolved=
// 홈 화면 피드: 내 기록 + 다른 사용자의 전체공개 기록 (게스트는 전체공개 기록만).
// 어떤 조합으로 와도 그대로 서비스에 넘기고, 필터링 로직은 서비스(SQL) 쪽에서 처리한다.
// 이 라우트는 optionalAuth 를 거치므로 게스트면 req.userId 가 undefined 로 넘어가고,
// 서비스가 그걸 보고 "전체공개 기록만" 조건을 건다.
export async function list(req, res) {
  const data = await recordService.listFeedRecords(req.userId, req.query);
  res.json({ message: 'ok', data });
}

// GET /api/records/mine?...&visibility=public|private — 내 기록 페이지: 본인 기록만.
// requireAuth 를 거치므로 req.userId 가 항상 있고, 필터는 홈 피드와 같은 것 + visibility(공개 여부) 를 받는다.
export async function listMine(req, res) {
  const data = await recordService.listRecords(req.userId, req.query);
  res.json({ message: 'ok', data });
}

// GET /api/records/:id — req.params.id 는 주소의 :id 부분(예: /records/7 → "7")
// 본인 기록이거나 전체공개 기록이면 볼 수 있다 (게스트 포함)
export async function get(req, res) {
  const data = await recordService.getRecord(req.userId, req.params.id);
  res.json({ message: 'ok', data });
}

// 작성 중인 제목/에러 메시지와 비슷한 과거 기록 추천. ?q=텍스트&exclude=record_id(수정 화면에서 자기 자신 제외용)
export async function similar(req, res) {
  const data = await recordService.findSimilarRecords(req.userId, req.query.q, req.query.exclude);
  res.json({ message: 'ok', data });
}

// req.body 에 title, error_message, cause, solution, code_snippet, reference_link,
// is_resolved, is_public, record_type, project_id, tags, tech_stacks 가 들어온다 (전부 선택적 — title 만 필수)
export async function create(req, res) {
  const data = await recordService.createRecord(req.userId, req.body);
  res.status(201).json({ message: '기록 생성', data });
}

// 수정도 생성과 같은 모양의 body 를 받아서 통째로 덮어쓴다 (부분 수정이 아니라 전체 교체)
export async function update(req, res) {
  const data = await recordService.updateRecord(req.userId, req.params.id, req.body);
  res.json({ message: '기록 수정', data });
}

export async function remove(req, res) {
  await recordService.deleteRecord(req.userId, req.params.id);
  res.json({ message: '기록 삭제', data: null }); // 삭제라 돌려줄 데이터가 없다
}

// "또 만났다" 버튼: 기록 내용은 안 바꾸고 encounters 테이블에 한 줄만 추가한다
export async function addEncounter(req, res) {
  await recordService.addEncounter(req.userId, req.params.id, req.body.memo);
  res.status(201).json({ message: '다시 만남 기록', data: null });
}
