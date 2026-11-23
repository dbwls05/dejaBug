// 에러 기록 요청 처리. 로그인한 사용자 번호는 requireAuth 미들웨어가 넣어준 req.userId 를 쓴다.
import * as recordService from '../services/recordService.js';

export async function list(req, res) {
  const data = await recordService.listRecords(req.userId, req.query);
  res.json({ message: 'ok', data });
}

export async function get(req, res) {
  const data = await recordService.getRecord(req.userId, req.params.id);
  res.json({ message: 'ok', data });
}

export async function create(req, res) {
  const data = await recordService.createRecord(req.userId, req.body);
  res.status(201).json({ message: '기록 생성', data });
}

export async function update(req, res) {
  const data = await recordService.updateRecord(req.userId, req.params.id, req.body);
  res.json({ message: '기록 수정', data });
}

export async function remove(req, res) {
  await recordService.deleteRecord(req.userId, req.params.id);
  res.json({ message: '기록 삭제', data: null });
}

export async function addEncounter(req, res) {
  await recordService.addEncounter(req.userId, req.params.id, req.body.memo);
  res.status(201).json({ message: '다시 만남 기록', data: null });
}
