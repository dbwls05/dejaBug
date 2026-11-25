// 프로젝트(기록 분류용 폴더 같은 개념)의 SQL 을 모아 둔 파일. 모든 쿼리는 user_id 로 본인 것만 다룬다.
import { pool } from '../db/pool.js';
import { httpError } from '../middleware/errorHandler.js';

export async function listProjects(userId) {
  const [rows] = await pool.query(
    'SELECT project_id, name FROM projects WHERE user_id = ? ORDER BY name',
    [userId]
  );
  return rows;
}

export async function createProject(userId, name) {
  const trimmed = (name || '').trim();
  if (!trimmed) throw httpError(400, '프로젝트 이름을 입력하세요.');

  const [exist] = await pool.query('SELECT project_id FROM projects WHERE user_id = ? AND name = ?', [userId, trimmed]);
  if (exist.length > 0) throw httpError(409, '이미 있는 프로젝트 이름입니다.');

  const [result] = await pool.query('INSERT INTO projects (user_id, name) VALUES (?, ?)', [userId, trimmed]);
  return { project_id: result.insertId, name: trimmed };
}
