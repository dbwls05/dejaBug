// MySQL 커넥션 풀. 요청마다 연결을 새로 만들지 않고 미리 만든 연결을 돌려 쓴다.
// 사용법: const [rows] = await pool.query('SELECT ...', [값들]);
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  charset: 'utf8mb4', // 한글·이모지 저장을 위해
  waitForConnections: true, // 놀고 있는 연결이 없으면 에러 대신 "빌 때까지" 기다린다
  connectionLimit: 10, // 풀에 동시에 유지할 연결 최대 개수
});
