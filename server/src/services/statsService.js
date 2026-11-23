// 통계(집계) 쿼리 모음. JOIN + GROUP BY 를 사용한다.
import { pool } from '../db/pool.js';

export async function getStats(userId) {
  // 태그별 기록 수
  const [byTag] = await pool.query(
    `SELECT t.name, COUNT(*) AS count
       FROM tags t JOIN record_tags rt ON rt.tag_id = t.tag_id
      WHERE t.user_id = ?
      GROUP BY t.tag_id, t.name
      ORDER BY count DESC`,
    [userId]
  );

  // 월별 기록 수
  const [byMonth] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
       FROM records WHERE user_id = ?
      GROUP BY month ORDER BY month`,
    [userId]
  );

  // 가장 자주 다시 만난 에러 TOP 5
  const [topEncountered] = await pool.query(
    `SELECT r.record_id, r.title, COUNT(e.encounter_id) AS count
       FROM records r JOIN encounters e ON e.record_id = r.record_id
      WHERE r.user_id = ?
      GROUP BY r.record_id, r.title
      ORDER BY count DESC
      LIMIT 5`,
    [userId]
  );

  return { byTag, byMonth, topEncountered };
}
