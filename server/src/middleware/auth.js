// 로그인 확인 미들웨어. 요청 헤더의 JWT 를 검사해서 req.userId 에 로그인한 사용자 번호를 넣는다.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { httpError } from './errorHandler.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''; // "Bearer 토큰" 형태
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, '로그인이 필요합니다.');

  try {
    req.userId = jwt.verify(token, env.jwt.secret).userId;
  } catch {
    throw httpError(401, '로그인이 만료되었거나 올바르지 않습니다.');
  }
  next();
}
