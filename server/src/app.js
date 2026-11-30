// Express 앱을 조립하는 파일. (서버를 실제로 켜는 일은 server.js 가 한다)
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import recordRoutes from './routes/records.js';
import projectRoutes from './routes/projects.js';
import statsRoutes from './routes/stats.js';

const app = express();

app.use(cors({ origin: env.clientOrigin })); // 지정한 클라이언트 주소에서 오는 요청만 허용
app.use(express.json()); // 요청 본문의 JSON 을 req.body 로 읽는다

// 연결 확인용: DB 에 SELECT 1 을 실행해 본다
// (Express 5 는 async 함수에서 난 에러를 자동으로 에러 핸들러에 넘겨준다)
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ message: 'ok', data: { db: true } });
});

// 주소 앞부분(/api/auth 등)으로 어떤 라우터가 요청을 받을지 나눈다.
// 예: POST /api/records 요청은 recordRoutes 안의 라우트들로 전달된다.
app.use('/api/auth', authRoutes);
app.use('/api/records', recordRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/stats', statsRoutes);

// 에러 핸들러는 express 의 규칙상 (err, req, res, next) 4개 인자를 받는 미들웨어인데,
// 반드시 모든 라우트를 등록한 "다음"에 와야 그 라우트들에서 던진 에러를 받을 수 있다.
app.use(errorHandler); // 반드시 라우트들 뒤에 둔다

export default app;
