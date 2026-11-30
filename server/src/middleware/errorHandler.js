// 공통 에러 처리. 모든 에러 응답을 { message, data } 형식으로 통일한다.

// 의도한 에러(잘못된 입력, 권한 없음 등)를 만들 때 쓴다: throw httpError(404, '없는 기록입니다.')
// 일반 Error 객체에 status(응답으로 쓸 HTTP 상태 코드)만 하나 더 붙인 것뿐이다.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Express 는 인자가 4개(err, req, res, next)인 함수를 에러 처리기로 인식한다.
// 컨트롤러의 async 함수 안에서 throw 된 에러(또는 await 가 reject 된 에러)는
// Express 5 부터는 자동으로 여기까지 전달돼서, 각 라우트마다 try/catch 를 안 써도 된다.
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  // 서버 내부 오류의 자세한 내용은 로그에만 남기고, 사용자에게는 일반 문구만 보낸다
  if (status >= 500) console.error(err);
  const message = status >= 500 ? '서버 오류가 발생했습니다.' : err.message;
  res.status(status).json({ message, data: null });
}
