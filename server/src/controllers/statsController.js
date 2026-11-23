// 통계 요청 처리.
import * as statsService from '../services/statsService.js';

export async function get(req, res) {
  const data = await statsService.getStats(req.userId);
  res.json({ message: 'ok', data });
}
