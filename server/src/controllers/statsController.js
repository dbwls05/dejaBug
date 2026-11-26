// 통계 요청 처리.
import * as statsService from '../services/statsService.js';

// GET /api/stats — data 모양: { byTag, byMonth, topEncountered } (statsService 참고)
export async function get(req, res) {
  const data = await statsService.getStats(req.userId);
  res.json({ message: 'ok', data });
}
