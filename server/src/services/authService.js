// 회원가입·로그인의 DB 작업과 규칙을 담당하는 파일.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { httpError } from '../middleware/errorHandler.js';

export async function register({ email, password, nickname }) {
  if (!email || !password || !nickname) throw httpError(400, '이메일, 비밀번호, 닉네임을 모두 입력하세요.');
  if (password.length < 6) throw httpError(400, '비밀번호는 6자 이상이어야 합니다.');

  const [exist] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email]);
  if (exist.length > 0) throw httpError(409, '이미 가입된 이메일입니다.');

  const hash = await bcrypt.hash(password, 10); // 비밀번호는 해시로만 저장
  const [result] = await pool.query(
    'INSERT INTO users (email, password_hash, nickname) VALUES (?, ?, ?)',
    [email, hash, nickname]
  );
  return { userId: result.insertId };
}

export async function login({ email, password }) {
  const [rows] = await pool.query(
    'SELECT user_id, password_hash, nickname FROM users WHERE email = ?',
    [email]
  );
  const user = rows[0];
  // 이메일이 틀렸는지 비밀번호가 틀렸는지 알려주지 않는다 (보안)
  if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
    throw httpError(401, '이메일 또는 비밀번호가 올바르지 않습니다.');
  }
  const token = jwt.sign({ userId: user.user_id }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  return { token, nickname: user.nickname };
}
