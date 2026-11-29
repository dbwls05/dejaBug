-- DB 샘플 데이터 파일.
-- 실행 순서: 1) mysql -u root -p < schema.sql   2) mysql -u root -p < sample.sql
-- 테이블이 비어 있는 DB 에 한 번만 실행한다 (id 를 직접 지정하므로 다시 실행하면 중복 키 에러가 난다).
-- 아래 계정과 기록은 모두 예시 데이터다.
--   sample1@example.com / sample1234
--   sample2@example.com / sample1234
SET NAMES utf8mb4;
USE dejabug;

START TRANSACTION;

-- 회원 (password_hash 는 위 예시 비밀번호의 bcrypt 해시)
INSERT INTO users (user_id, email, password_hash, nickname, created_at) VALUES
  (101, 'sample1@example.com', '$2b$10$WDZXd31ag5L46ws96m6CKON4BWp0kxaSm2ay9Az/i5F/dcsNhKwqC', '샘플개발자', '2026-09-01 09:00:00'),
  (102, 'sample2@example.com', '$2b$10$B33VkPHEr9lPloX5.1hRZ.OOytEjaRH3dMU64zDtlSOmy1rXw4YFO', '예시사용자', '2026-09-03 10:30:00');

-- 프로젝트
INSERT INTO projects (project_id, user_id, name, created_at) VALUES
  (101, 101, '쇼핑몰 웹사이트', '2026-09-01 09:10:00'),
  (102, 101, '게시판 API', '2026-10-05 13:00:00'),
  (103, 102, '날씨 앱', '2026-09-04 11:00:00');

-- 기록 (project_id 가 NULL 이면 미분류. 노트는 solution 에 내용을 저장한다)
INSERT INTO records
  (record_id, user_id, project_id, record_type, title, error_message, cause, solution, code_snippet, reference_link, is_resolved, is_public, created_at, updated_at)
VALUES
  (101, 101, 101, 'error',
   '버튼 클릭 시 Cannot read properties of null 오류',
   'TypeError: Cannot read properties of null (reading ''addEventListener'')',
   'HTML 요소가 만들어지기 전에 스크립트가 실행되어 `querySelector` 결과가 `null`이었다.',
   '`script` 태그에 `defer`를 추가해 HTML 을 모두 읽은 뒤 실행되게 했다.',
   'const button = document.querySelector(''#buy'');\nbutton.addEventListener(''click'', buy);',
   'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script',
   TRUE, TRUE, '2026-09-08 16:20:00', '2026-09-08 17:00:00'),
  (102, 101, 101, 'error',
   'API 요청이 CORS 정책에 막힘',
   'Access to fetch has been blocked by CORS policy',
   '서버가 허용한 출처와 화면을 띄운 주소가 달랐다.',
   '서버의 `cors` 설정에서 `origin` 값을 화면 주소와 똑같이 맞췄다.',
   'app.use(cors({ origin: ''http://127.0.0.1:5500'' }));',
   'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS',
   TRUE, FALSE, '2026-09-21 14:05:00', '2026-09-21 14:40:00'),
  (103, 101, 102, 'error',
   'MySQL 접속 시 Access denied 오류',
   'Error: Access denied for user ''root''@''localhost'' (using password: YES)',
   '.env 에 적은 DB 비밀번호가 실제 값과 달랐다.',
   '.env 의 DB_PASSWORD 값을 고치고 서버를 다시 실행했다.',
   NULL, NULL,
   TRUE, FALSE, '2026-10-07 15:30:00', '2026-10-07 15:45:00'),
  (104, 101, 102, 'error',
   '게시글 작성 요청에서 req.body 가 undefined',
   'TypeError: Cannot destructure property ''title'' of ''req.body'' as it is undefined.',
   '요청 본문의 JSON 을 읽는 미들웨어를 등록하지 않은 것으로 보인다.',
   NULL,
   'const { title } = req.body;',
   'https://expressjs.com/en/api.html#express.json',
   FALSE, FALSE, '2026-10-19 11:10:00', '2026-10-19 11:10:00'),
  (105, 101, NULL, 'note',
   '직전 커밋 메시지 고치기',
   NULL, NULL,
   '아직 push 하지 않은 커밋의 메시지는 `--amend` 로 고친다.',
   'git commit --amend -m "새 메시지"',
   'https://git-scm.com/docs/git-commit',
   FALSE, TRUE, '2026-11-02 10:00:00', '2026-11-02 10:00:00'),
  (106, 102, 103, 'error',
   '3000번 포트가 이미 사용 중',
   'Error: listen EADDRINUSE: address already in use :::3000',
   '이전에 실행한 서버가 종료되지 않고 남아 있었다.',
   '3000번 포트를 쓰는 프로세스를 종료한 뒤 다시 실행했다.',
   'netstat -ano | findstr :3000',
   NULL,
   TRUE, TRUE, '2026-09-11 17:25:00', '2026-09-11 17:35:00'),
  (107, 102, 103, 'error',
   '비동기 함수 결과가 Promise 로 출력됨',
   NULL,
   '`await` 없이 비동기 함수의 반환값을 바로 사용했다.',
   '호출하는 함수에 `async` 를 붙이고 결과를 `await` 로 받았다.',
   'const weather = await getWeather(city);',
   'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await',
   TRUE, FALSE, '2026-10-14 12:00:00', '2026-10-14 12:20:00');

-- 태그 (사용자별로 따로 저장한다)
INSERT INTO tags (tag_id, user_id, name) VALUES
  (101, 101, 'DOM'),
  (102, 101, 'CORS'),
  (103, 101, '데이터베이스'),
  (104, 101, '서버'),
  (105, 101, '커밋'),
  (106, 102, '서버'),
  (107, 102, '비동기');

INSERT INTO record_tags (record_id, tag_id) VALUES
  (101, 101),
  (102, 102), (102, 104),
  (103, 103), (103, 104),
  (104, 104),
  (105, 105),
  (106, 106),
  (107, 107);

-- 기술 스택 (사용자별로 따로 저장한다)
INSERT INTO tech_stacks (tech_stack_id, user_id, name) VALUES
  (101, 101, 'JavaScript'),
  (102, 101, 'Express'),
  (103, 101, 'MySQL'),
  (104, 101, 'Git'),
  (105, 102, 'JavaScript'),
  (106, 102, 'Node.js');

INSERT INTO record_tech_stacks (record_id, tech_stack_id) VALUES
  (101, 101),
  (102, 101), (102, 102),
  (103, 102), (103, 103),
  (104, 102),
  (105, 104),
  (106, 106),
  (107, 105);

-- 다시 만남 기록
INSERT INTO encounters (encounter_id, record_id, encountered_at, memo) VALUES
  (101, 101, '2026-09-15 15:05:00', '장바구니 페이지에서 다시 발생'),
  (102, 101, '2026-10-02 17:40:00', '로그인 페이지에서 다시 발생'),
  (103, 101, '2026-11-04 14:10:00', NULL),
  (104, 102, '2026-10-12 13:20:00', '포트 번호를 바꾼 뒤 다시 발생'),
  (105, 103, '2026-11-10 09:50:00', NULL),
  (106, 106, '2026-10-01 16:00:00', '터미널을 그냥 닫은 뒤 다시 발생');

COMMIT;
