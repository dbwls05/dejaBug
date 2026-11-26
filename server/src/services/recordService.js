// 에러 기록(+태그, 다시 만남)의 SQL 을 모아 둔 파일. 모든 쿼리는 user_id 로 본인 것만 다룬다.
import { pool } from '../db/pool.js';
import { httpError } from '../middleware/errorHandler.js';

// record_type 은 'error' | 'note' 둘 중 하나만 허용한다 (그 외 값은 전부 'error' 로 취급)
function normalizeRecordType(value) {
  return value === 'note' ? 'note' : 'error';
}

// 목록 + 검색. q: 키워드, tag: 태그 이름, tech: 기술 스택 이름, type: 'error' | 'note',
// project: 프로젝트 id ('none' 이면 미분류), resolved: 'true' | 'false' (해결 여부 필터)
export async function listRecords(userId, { q, tag, tech, type, project, resolved }) {
  const where = ['r.user_id = ?'];
  const params = [userId];

  if (type === 'error' || type === 'note') {
    where.push('r.record_type = ?');
    params.push(type);
  }
  if (project === 'none') {
    where.push('r.project_id IS NULL');
  } else if (project) {
    where.push('r.project_id = ?');
    params.push(project);
  }
  if (q) {
    where.push('(r.title LIKE ? OR r.error_message LIKE ? OR r.cause LIKE ? OR r.solution LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (tag) {
    where.push(`EXISTS (
      SELECT 1 FROM record_tags rt2 JOIN tags t2 ON t2.tag_id = rt2.tag_id
      WHERE rt2.record_id = r.record_id AND t2.name = ?)`);
    params.push(tag);
  }
  if (tech) {
    where.push(`EXISTS (
      SELECT 1 FROM record_tech_stacks rts2 JOIN tech_stacks ts2 ON ts2.tech_stack_id = rts2.tech_stack_id
      WHERE rts2.record_id = r.record_id AND ts2.name = ?)`);
    params.push(tech);
  }
  if (resolved === 'true' || resolved === 'false') {
    where.push('r.is_resolved = ?');
    params.push(resolved === 'true');
  }

  const [rows] = await pool.query(
    `SELECT r.record_id, r.title, r.record_type, r.is_resolved, r.created_at, r.project_id, p.name AS project_name,
            (SELECT COUNT(*) FROM encounters e WHERE e.record_id = r.record_id) AS encounter_count,
            (SELECT GROUP_CONCAT(t.name) FROM record_tags rt JOIN tags t ON t.tag_id = rt.tag_id WHERE rt.record_id = r.record_id) AS tags,
            (SELECT GROUP_CONCAT(ts.name) FROM record_tech_stacks rts JOIN tech_stacks ts ON ts.tech_stack_id = rts.tech_stack_id WHERE rts.record_id = r.record_id) AS tech_stacks
       FROM records r
       LEFT JOIN projects p ON p.project_id = r.project_id
      WHERE ${where.join(' AND ')}
      ORDER BY r.created_at DESC`,
    params
  );
  return rows.map((r) => ({
    ...r,
    tags: r.tags ? r.tags.split(',') : [],
    tech_stacks: r.tech_stacks ? r.tech_stacks.split(',') : [],
  }));
}

export async function getRecord(userId, recordId) {
  const [rows] = await pool.query(
    `SELECT r.*, p.name AS project_name FROM records r
      LEFT JOIN projects p ON p.project_id = r.project_id
     WHERE r.record_id = ? AND r.user_id = ?`,
    [recordId, userId]
  );
  if (rows.length === 0) throw httpError(404, '기록을 찾을 수 없습니다.');

  const [tags] = await pool.query(
    `SELECT t.name FROM record_tags rt JOIN tags t ON t.tag_id = rt.tag_id
      WHERE rt.record_id = ? ORDER BY t.name`,
    [recordId]
  );
  const [techStacks] = await pool.query(
    `SELECT ts.name FROM record_tech_stacks rts JOIN tech_stacks ts ON ts.tech_stack_id = rts.tech_stack_id
      WHERE rts.record_id = ? ORDER BY ts.name`,
    [recordId]
  );
  const [encounters] = await pool.query(
    'SELECT encounter_id, encountered_at, memo FROM encounters WHERE record_id = ? ORDER BY encountered_at DESC',
    [recordId]
  );
  return { ...rows[0], tags: tags.map((t) => t.name), tech_stacks: techStacks.map((t) => t.name), encounters };
}

// 비슷한 과거 기록 추천. 제목/에러 메시지에서 뽑아낸 단어가 제목·에러 메시지에
// 많이 겹치는 기록일수록 위로 온다. (임베딩/형태소 분석 없이 쓸 수 있는 가장 단순한 방식)
export async function findSimilarRecords(userId, text, excludeRecordId) {
  const words = [...new Set((text || '').split(/[^0-9A-Za-z가-힣]+/).filter((w) => w.length >= 2))].slice(0, 10);
  if (words.length === 0) return [];

  const matchExprs = words.map(() => '(CASE WHEN (r.title LIKE ? OR r.error_message LIKE ?) THEN 1 ELSE 0 END)');
  const matchParams = [];
  for (const w of words) matchParams.push(`%${w}%`, `%${w}%`);

  const where = ['r.user_id = ?'];
  const whereParams = [userId];
  if (excludeRecordId) {
    where.push('r.record_id != ?');
    whereParams.push(excludeRecordId);
  }

  const [rows] = await pool.query(
    `SELECT r.record_id, r.title, r.is_resolved,
            (${matchExprs.join(' + ')}) AS match_score
       FROM records r
      WHERE ${where.join(' AND ')}
      HAVING match_score > 0
      ORDER BY match_score DESC, r.created_at DESC
      LIMIT 5`,
    [...matchParams, ...whereParams]
  );
  return rows;
}

// 태그 이름 목록을 기록에 연결한다. 없는 태그는 새로 만든다. (트랜잭션 안에서 호출)
async function saveTags(conn, userId, recordId, tagNames) {
  await conn.query('DELETE FROM record_tags WHERE record_id = ?', [recordId]);
  const names = [...new Set((tagNames || []).map((n) => n.trim()).filter(Boolean))];
  for (const name of names) {
    await conn.query('INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)', [userId, name]);
    const [[tag]] = await conn.query('SELECT tag_id FROM tags WHERE user_id = ? AND name = ?', [userId, name]);
    await conn.query('INSERT INTO record_tags (record_id, tag_id) VALUES (?, ?)', [recordId, tag.tag_id]);
  }
}

// 기술 스택 이름 목록을 기록에 연결한다. 없는 기술 스택은 새로 만든다. (트랜잭션 안에서 호출)
async function saveTechStacks(conn, userId, recordId, techNames) {
  await conn.query('DELETE FROM record_tech_stacks WHERE record_id = ?', [recordId]);
  const names = [...new Set((techNames || []).map((n) => n.trim()).filter(Boolean))];
  for (const name of names) {
    await conn.query('INSERT IGNORE INTO tech_stacks (user_id, name) VALUES (?, ?)', [userId, name]);
    const [[tech]] = await conn.query('SELECT tech_stack_id FROM tech_stacks WHERE user_id = ? AND name = ?', [userId, name]);
    await conn.query('INSERT INTO record_tech_stacks (record_id, tech_stack_id) VALUES (?, ?)', [recordId, tech.tech_stack_id]);
  }
}

// 기록 저장과 태그 저장은 한 묶음이어야 하므로 트랜잭션을 쓴다 (중간에 실패하면 전부 취소)
async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// project_id 가 왔으면 본인 소유 프로젝트가 맞는지 확인한다 (남의 프로젝트에 붙이는 것 방지)
async function resolveProjectId(conn, userId, projectId) {
  if (projectId === undefined || projectId === null || projectId === '') return null;
  const [rows] = await conn.query('SELECT project_id FROM projects WHERE project_id = ? AND user_id = ?', [projectId, userId]);
  if (rows.length === 0) throw httpError(400, '유효하지 않은 프로젝트입니다.');
  return rows[0].project_id;
}

export function createRecord(userId, body) {
  if (!body.title) throw httpError(400, '제목을 입력하세요.');
  return withTransaction(async (conn) => {
    const projectId = await resolveProjectId(conn, userId, body.project_id);
    const [result] = await conn.query(
      `INSERT INTO records (user_id, project_id, record_type, title, error_message, cause, solution, code_snippet, reference_link, is_resolved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, projectId, normalizeRecordType(body.record_type), body.title, body.error_message, body.cause, body.solution, body.code_snippet, body.reference_link, !!body.is_resolved]
    );
    await saveTags(conn, userId, result.insertId, body.tags);
    await saveTechStacks(conn, userId, result.insertId, body.tech_stacks);
    return { record_id: result.insertId };
  });
}

export function updateRecord(userId, recordId, body) {
  if (!body.title) throw httpError(400, '제목을 입력하세요.');
  return withTransaction(async (conn) => {
    const projectId = await resolveProjectId(conn, userId, body.project_id);
    const [result] = await conn.query(
      `UPDATE records SET title = ?, record_type = ?, error_message = ?, cause = ?, solution = ?, code_snippet = ?, reference_link = ?, is_resolved = ?, project_id = ?
        WHERE record_id = ? AND user_id = ?`,
      [body.title, normalizeRecordType(body.record_type), body.error_message, body.cause, body.solution, body.code_snippet, body.reference_link, !!body.is_resolved, projectId, recordId, userId]
    );
    if (result.affectedRows === 0) throw httpError(404, '기록을 찾을 수 없습니다.');
    await saveTags(conn, userId, recordId, body.tags);
    await saveTechStacks(conn, userId, recordId, body.tech_stacks);
    return { record_id: Number(recordId) };
  });
}

export async function deleteRecord(userId, recordId) {
  const [result] = await pool.query('DELETE FROM records WHERE record_id = ? AND user_id = ?', [recordId, userId]);
  if (result.affectedRows === 0) throw httpError(404, '기록을 찾을 수 없습니다.');
}

// "또 만났다" 한 번 기록
export async function addEncounter(userId, recordId, memo) {
  await getRecord(userId, recordId); // 본인 기록인지 확인 (아니면 404)
  await pool.query('INSERT INTO encounters (record_id, memo) VALUES (?, ?)', [recordId, memo || null]);
}
