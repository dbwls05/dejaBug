// 프로젝트(기록 분류용 폴더 같은 개념)의 SQL 을 모아 둔 파일. 모든 쿼리는 user_id 로 본인 것만 다룬다.
import { pool } from '../db/pool.js';
import { httpError } from '../middleware/errorHandler.js';

export async function listProjects(userId) {
  const [rows] = await pool.query(
    'SELECT project_id, name, created_at FROM projects WHERE user_id = ? ORDER BY name',
    [userId]
  );
  return rows;
}

export async function createProject(userId, name) {
  // 앞뒤 공백만 있는 이름("   ")이나 빈 문자열을 걸러낸다
  const trimmed = (name || '').trim();
  if (!trimmed) throw httpError(400, '프로젝트 이름을 입력하세요.');

  // schema.sql 에 UNIQUE(user_id, name) 제약이 있긴 하지만, 그 에러 메시지를 그대로 보여주는
  // 대신 미리 조회해서 우리가 원하는 메시지로 409(Conflict)를 응답한다.
  const [exist] = await pool.query('SELECT project_id FROM projects WHERE user_id = ? AND name = ?', [userId, trimmed]);
  if (exist.length > 0) throw httpError(409, '이미 있는 프로젝트 이름입니다.');

  const [result] = await pool.query('INSERT INTO projects (user_id, name) VALUES (?, ?)', [userId, trimmed]);
  return { project_id: result.insertId, name: trimmed };
}

// 프로젝트 삭제 (본인 것만). 소속 기록은 지워지지 않고, schema.sql 의 ON DELETE SET NULL 로 미분류가 된다.
export async function deleteProject(userId, projectId) {
  const [result] = await pool.query('DELETE FROM projects WHERE project_id = ? AND user_id = ?', [projectId, userId]);
  if (result.affectedRows === 0) throw httpError(404, '프로젝트를 찾을 수 없습니다.');
}
