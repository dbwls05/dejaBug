// 요청(req)을 꺼내 서비스에 넘기고, 결과를 { message, data } 로 응답하는 역할.
import * as authService from '../services/authService.js';

export async function register(req, res) {
  const data = await authService.register(req.body);
  res.status(201).json({ message: '가입 완료', data });
}

export async function login(req, res) {
  const data = await authService.login(req.body);
  res.json({ message: '로그인 성공', data });
}
