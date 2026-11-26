// 서버 시작점. DB 연결을 먼저 확인한 뒤 포트를 열고 요청을 받기 시작한다.
import app from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

// 최상위 await: 모듈 안에서 바로 await 를 쓸 수 있다 (Node 의 ES 모듈 기능).
// DB 에 연결이 안 되는 상태로 서버를 켜봐야 모든 API 가 실패할 테니,
// 연결을 먼저 확인하고 실패하면 아예 서버를 켜지 않고 종료한다.
try {
  await pool.query('SELECT 1');
  console.log(`[DB] 연결 성공 (${env.db.host}:${env.db.port}/${env.db.database})`);
} catch (err) {
  console.error(`[DB] 연결 실패: ${err.code || err.message}`);
  process.exit(1); // 0이 아닌 코드로 종료해야 "비정상 종료"로 처리된다
}

// 여기서 비로소 포트를 열고 실제 요청을 받기 시작한다
app.listen(env.port, () => {
  console.log(`[서버] http://localhost:${env.port} 에서 실행 중`);
});
