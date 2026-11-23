// 서버 시작점. DB 연결을 먼저 확인한 뒤 포트를 열고 요청을 받기 시작한다.
import app from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

try {
  await pool.query('SELECT 1');
  console.log(`[DB] 연결 성공 (${env.db.host}:${env.db.port}/${env.db.database})`);
} catch (err) {
  console.error(`[DB] 연결 실패: ${err.code || err.message}`);
  process.exit(1);
}

app.listen(env.port, () => {
  console.log(`[서버] http://localhost:${env.port} 에서 실행 중`);
});
