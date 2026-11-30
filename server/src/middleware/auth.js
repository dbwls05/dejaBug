// 로그인 확인 미들웨어. 요청 헤더의 JWT 를 검사해서 req.userId 에 로그인한 사용자 번호를 넣는다.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { httpError } from './errorHandler.js';

// 로그인이 필요한 라우트 앞에 router.use(requireAuth) 로 붙여서 쓴다.
// 통과하면 이 요청을 처리하는 모든 다음 코드(컨트롤러 등)에서 req.userId 로 "누가 요청했는지" 알 수 있다.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''; // "Bearer 토큰" 형태
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, '로그인이 필요합니다.'); // 헤더 자체가 없으면 바로 거부

  try {
    // jwt.verify 는 서명을 검증하고, 맞으면 토큰 발급 시 넣었던 내용({ userId })을 돌려준다.
    // 서명이 안 맞거나(위조) 유효기간이 지났으면 에러를 던진다.
    req.userId = jwt.verify(token, env.jwt.secret).userId;
  } catch {
    throw httpError(401, '로그인이 만료되었거나 올바르지 않습니다.');
  }
  next(); // 검증 통과 — 다음 미들웨어/컨트롤러로 넘어간다
}

// "로그인은 선택"인 라우트용 미들웨어 (홈 피드 목록, 기록 상세 조회).
// requireAuth 와 토큰을 꺼내고 검증하는 방식은 똑같지만, 실패했을 때의 동작이 다르다:
//   - requireAuth : 토큰이 없거나 잘못됐으면 401 에러를 던져서 요청 자체를 막는다.
//   - optionalAuth: 토큰이 없거나 잘못됐으면 그냥 "게스트" 로 보고 통과시킨다 (req.userId 가 undefined).
// 이렇게 하면 컨트롤러/서비스는 req.userId 가 있으면 "로그인한 사용자", 없으면 "게스트" 로
// 구분해서, 같은 주소 하나로 두 경우를 모두 처리할 수 있다 (예: 게스트는 전체공개 기록만 보여주기).
export function optionalAuth(req, res, next) {
  const header = req.headers.authorization || ''; // "Bearer 토큰" 형태 (없으면 빈 문자열)
  const token = header.startsWith('Bearer ') ? header.slice(7) : null; // "Bearer " 7글자를 잘라내고 토큰만 남긴다
  if (token) {
    try {
      // 서명이 맞고 만료되지 않았으면, 토큰 발급 때 넣어 둔 userId 를 꺼내서 요청 객체에 붙인다
      req.userId = jwt.verify(token, env.jwt.secret).userId;
    } catch {
      // 만료됐거나 위조된 토큰이면 에러를 내지 않고 게스트로 취급한다.
      // (공개 기록을 보는 데는 로그인이 필요 없으니, 토큰이 낡았다는 이유로 화면을 막을 필요가 없다)
    }
  }
  next(); // 로그인 여부와 상관없이 항상 다음 단계(컨트롤러)로 넘어간다
}
