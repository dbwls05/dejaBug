// 통계(집계) 쿼리 모음. JOIN + GROUP BY 를 사용한다.
import { pool } from '../db/pool.js';

export async function getStats(userId) {
  // 태그별 기록 수: tags ↔ record_tags 를 조인해서, 태그 하나당 몇 개의 기록에 쓰였는지 센다.
  // GROUP BY 를 태그 단위로 묶었기 때문에 COUNT(*) 가 "그 태그가 달린 기록 수"가 된다.
  const [byTag] = await pool.query(
    `SELECT t.name, COUNT(*) AS count
       FROM tags t JOIN record_tags rt ON rt.tag_id = t.tag_id
      WHERE t.user_id = ?
      GROUP BY t.tag_id, t.name
      ORDER BY count DESC`,
    [userId]
  );

  // 월별 기록 수: created_at(날짜+시간)에서 "YYYY-MM" 부분만 뽑아 그 값으로 묶는다.
  // 예: 2026-03-05 10:00 과 2026-03-20 09:00 은 둘 다 "2026-03" 으로 묶여서 하나로 집계된다.
  const [byMonth] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
       FROM records WHERE user_id = ?
      GROUP BY month ORDER BY month`,
    [userId]
  );

  // 가장 자주 다시 만난 에러 TOP 5: 기록과 encounters(다시 만났다 기록)를 조인해서
  // 기록별로 encounter 가 몇 개 쌓였는지 세고, 많은 순으로 상위 5개만 가져온다.
  // (JOIN 이라서 encounter 가 하나도 없는 기록은 이 목록에 아예 안 나온다)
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
