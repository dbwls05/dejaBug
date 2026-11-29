// 요청(req)을 꺼내 서비스에 넘기고, 결과를 { message, data } 로 응답하는 역할.
import * as authService from '../services/authService.js';

// POST /api/auth/register 의 body: { email, password, nickname }
export async function register(req, res) {
  const data = await authService.register(req.body);
  res.status(201).json({ message: '가입 완료', data }); // 201 = 새로 만들어졌다는 뜻의 상태 코드
}

// POST /api/auth/login 의 body: { email, password } → 성공하면 { token, nickname } 을 돌려준다
export async function login(req, res) {
  const data = await authService.login(req.body);
  res.json({ message: '로그인 성공', data });
}

// GET /api/auth/me — 내 계정 정보 (이메일, 닉네임, 가입일)
export async function me(req, res) {
  const data = await authService.getMe(req.userId);
  res.json({ message: 'ok', data });
}

// DELETE /api/auth/me 의 body: { password } — 회원 탈퇴
export async function removeMe(req, res) {
  await authService.deleteAccount(req.userId, req.body?.password);
  res.json({ message: '회원 탈퇴', data: null });
}
