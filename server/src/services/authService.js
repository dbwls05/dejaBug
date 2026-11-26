// 회원가입·로그인의 DB 작업과 규칙을 담당하는 파일.
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { env } from '../config/env.js';
import { httpError } from '../middleware/errorHandler.js';

export async function register({ email, password, nickname }) {
  if (!email || !password || !nickname) throw httpError(400, '이메일, 비밀번호, 닉네임을 모두 입력하세요.');
  if (password.length < 6) throw httpError(400, '비밀번호는 6자 이상이어야 합니다.');

  // 이메일 중복 체크를 INSERT 전에 미리 해서, DB 의 UNIQUE 제약 에러(암호화된 메시지) 대신
  // 우리가 원하는 메시지로 바로 응답할 수 있게 한다.
  const [exist] = await pool.query('SELECT user_id FROM users WHERE email = ?', [email]);
  if (exist.length > 0) throw httpError(409, '이미 가입된 이메일입니다.');

  // bcrypt.hash 는 비밀번호 원문을 단방향으로 암호화한다 (되돌릴 수 없음).
  // 10 은 "라운드 수" — 숫자가 클수록 계산이 오래 걸려서 무차별 대입 공격에 강해지지만 느려진다.
  const hash = await bcrypt.hash(password, 10); // 비밀번호는 해시로만 저장
  const [result] = await pool.query(
    'INSERT INTO users (email, password_hash, nickname) VALUES (?, ?, ?)',
    [email, hash, nickname]
  );
  return { userId: result.insertId }; // insertId: 방금 만든 행의 자동증가 PK
}

export async function login({ email, password }) {
  const [rows] = await pool.query(
    'SELECT user_id, password_hash, nickname FROM users WHERE email = ?',
    [email]
  );
  const user = rows[0]; // 이메일이 없으면 rows 는 빈 배열이라 user 는 undefined
  // 이메일이 틀렸는지 비밀번호가 틀렸는지 알려주지 않는다 (보안)
  // bcrypt.compare 는 원문 비밀번호와 저장된 해시를 비교해서 맞는지만 true/false 로 알려준다
  if (!user || !(await bcrypt.compare(password || '', user.password_hash))) {
    throw httpError(401, '이메일 또는 비밀번호가 올바르지 않습니다.');
  }
  // jwt.sign: { userId } 를 담은 토큰을 비밀키로 서명해서 발급한다.
  // 이 토큰 안의 userId 는 누구나 디코딩해서 볼 수 있지만(암호화가 아니라 서명이라서),
  // 서명이 없으면 서버가 위조된 토큰임을 바로 알아챈다. expiresIn 이 지나면 만료된다.
  const token = jwt.sign({ userId: user.user_id }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  return { token, nickname: user.nickname };
}
