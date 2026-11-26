// 검색/필터/태그/기술 스택/해결 여부/재발 횟수 확인용 목데이터를 넣는 스크립트.
// 실행 (server 폴더에서): node scripts/seed-mock.js
// - 이미 가입된 계정에만 넣는다. 계정을 만들거나 비밀번호를 다루지 않는다.
// - 같은 제목의 기록이 있으면 건너뛰므로 여러 번 실행해도 중복되지 않는다.
// - 모든 기록은 "나만보기"로 저장한다.
// - 작성일과 "다시 만남" 날짜는 통계 확인용으로 정한 값이며 실제 발생일이 아니다.
// - "[확인 필요]" 표시가 있는 부분은 실제 경험으로 확인되지 않은 일반 설명이다. 확인 후 고쳐 쓴다.
import { pool } from '../src/db/pool.js';
import { createRecord } from '../src/services/recordService.js';

const EMAIL = 's2570@e-mirim.hs.kr';

const STOLINK = 'StoLink';
const GLOBAL = '2026 글로벌 프로젝트';
const SCENELOG = 'SceneLog';

const EXAMPLE_JS = '// 설명용 예시 코드 (실제 프로젝트 코드가 아님)\n';
const EXAMPLE_SQL = '-- 설명용 예시 SQL (실제 프로젝트 코드가 아님, 컬럼 이름은 임의)\n';

const records = [
  // ---------------- StoLink ----------------
  {
    project: STOLINK,
    type: 'error',
    title: '로그인 폼 submitBtn.disabled = true에서 Cannot set properties of null 오류 발생',
    error_message: "TypeError: Cannot set properties of null (setting 'disabled')",
    cause:
      "`form.querySelector('.btn-login')`의 결과가 `null`이었다. 그 상태에서 `submitBtn.disabled = true`를 실행해 오류가 났다.\n\n" +
      '`querySelector`는 호출한 요소의 **하위 요소** 중에 선택자와 맞는 것이 없으면 `null`을 반환한다.\n\n' +
      '[확인 필요] 선택자가 맞지 않았던 구체적인 이유(클래스 이름 불일치, 버튼이 form 바깥에 있음 등)',
    solution:
      '[확인 필요] 아래는 일반적인 해결 방법이다. 실제로 적용한 방법으로 고쳐 쓰기.\n\n' +
      '1. 로그인 버튼에 `btn-login` 클래스가 있는지 HTML에서 확인한다.\n' +
      '2. 버튼이 `form` 태그 안에 있는지 확인한다.\n' +
      '3. 필요하면 요소를 찾지 못한 경우를 처리해 원인을 바로 알 수 있게 한다.',
    code:
      "const submitBtn = form.querySelector('.btn-login'); // null\n" +
      'submitBtn.disabled = true; // 여기서 TypeError\n\n' +
      '// 점검용 예시\n' +
      "if (!submitBtn) console.error('.btn-login 요소를 form 안에서 찾지 못함');",
    link: 'https://developer.mozilla.org/en-US/docs/Web/API/Element/querySelector',
    resolved: true,
    tech: ['JavaScript', 'HTML'],
    tags: ['로그인', 'JavaScript', 'DOM', 'querySelector', 'null'],
    created: '2026-09-08 16:20:00',
    encounters: [
      ['2026-09-15 15:05:00', '[테스트] 재발 횟수 확인용'],
      ['2026-10-02 17:40:00', '[테스트] 재발 횟수 확인용'],
      ['2026-11-04 14:10:00', '[테스트] 재발 횟수 확인용'],
    ],
  },
  {
    project: STOLINK,
    type: 'error',
    title: '로그인·회원가입 수정 중 Git stash 적용 후 main 관련 파일에서 stash conflict 발생',
    error_message:
      '[확인 필요] 실제 출력 메시지로 교체. Git 충돌 메시지의 일반적인 형태:\nCONFLICT (content): Merge conflict in <파일 경로>',
    cause:
      '로그인/회원가입 페이지를 수정하면서 Git stash를 사용했다. 이후 main 관련 파일을 잘못 수정한 것 때문에 stash conflict가 발생했다.\n\n' +
      '[확인 필요] 충돌이 난 파일 이름, 실행한 명령어, 해결 과정. 해결했다면 "해결됨"으로 바꾸고 해결 방법을 적기.',
    solution: '',
    code:
      '# 상태를 확인할 때 쓰는 Git 명령어 (당시 실행 기록이 아님)\n' +
      'git status        # 충돌 난 파일 확인\n' +
      'git stash list    # 남아 있는 stash 확인\n' +
      'git stash show -p # stash에 담긴 변경 내용 확인',
    link: 'https://git-scm.com/docs/git-stash',
    resolved: false,
    tech: ['Git'],
    tags: ['Git', 'stash', '충돌', '로그인', '회원가입'],
    created: '2026-09-22 18:05:00',
    encounters: [['2026-10-13 16:30:00', '[테스트] 재발 횟수 확인용']],
  },
  {
    project: STOLINK,
    type: 'note',
    title: 'Supabase signIn으로 로그인 처리 후 ../index.html로 이동하도록 수정',
    content:
      '## 상황\n로그인 처리에 Supabase의 `signIn`을 사용하고, 로그인에 성공하면 `../index.html`로 이동하도록 수정했다.\n\n' +
      '## 다시 볼 때\n- 상대 경로 `../index.html`은 현재 HTML 파일의 상위 폴더를 기준으로 한다.\n' +
      '- 현재 supabase-js v2에서 이메일 로그인 메서드는 `signInWithPassword`다. 사용 중인 버전을 확인한다.',
    code:
      EXAMPLE_JS +
      'const { data, error } = await supabase.auth.signInWithPassword({ email, password });\n' +
      "if (!error) window.location.href = '../index.html';",
    link: 'https://supabase.com/docs/reference/javascript/auth-signinwithpassword',
    tech: ['JavaScript', 'Supabase'],
    tags: ['로그인', 'Supabase', '페이지 이동', '인증'],
    created: '2026-09-10 15:30:00',
  },
  {
    project: STOLINK,
    type: 'note',
    title: 'main.html 내용을 index.html로 옮기고 Git 커밋',
    content:
      '## 상황\n`main.html`의 내용을 `index.html`로 이동하면서 Git 커밋을 진행했다.\n\n' +
      '## 다시 볼 때\n- 커밋 전에 `git status`로 바뀐 파일을 확인한다.\n- `main.html`을 가리키던 링크나 이동 코드가 남아 있는지 검색한다.',
    code: '# 커밋 전 확인용 명령어 (당시 실행 기록이 아님)\ngit status\ngit diff --staged\ngit grep "main.html"',
    link: 'https://git-scm.com/docs/git-commit',
    tech: ['Git', 'HTML'],
    tags: ['Git', '커밋', '파일 구조', 'HTML'],
    created: '2026-09-17 17:10:00',
  },
  {
    project: STOLINK,
    type: 'note',
    title: 'Supabase Google 소셜 로그인 구현과 로그인 사용자 정보 가져오기',
    content:
      '## 상황\nSupabase로 Google 소셜 로그인을 구현하면서 로그인한 사용자의 정보를 가져와 활용했다.\n\n' +
      '## 다시 볼 때\n- 로그인은 `signInWithOAuth`, 현재 사용자 조회는 `getUser`를 사용한다(v2 기준).\n' +
      '- Google Cloud와 Supabase 양쪽의 리디렉션 URL 설정이 필요하다.',
    code:
      EXAMPLE_JS +
      "await supabase.auth.signInWithOAuth({ provider: 'google' });\n\n" +
      '// 리디렉션되어 돌아온 뒤\n' +
      'const { data: { user } } = await supabase.auth.getUser();',
    link: 'https://supabase.com/docs/guides/auth/social-login/auth-google',
    tech: ['JavaScript', 'Supabase'],
    tags: ['Supabase', 'Google 로그인', 'OAuth', '로그인'],
    created: '2026-10-06 16:45:00',
  },
  {
    project: STOLINK,
    type: 'note',
    title: 'MyPage에 user.email과 Google 프로필(full_name, avatar_url) 표시 시도',
    content:
      '## 상황\nMyPage에서 Supabase의 `user.email`과 Google metadata의 `full_name`, `avatar_url` 등을 활용해 사용자 정보를 표시하려 했다.\n\n' +
      '## 다시 볼 때\n- Google metadata는 보통 `user.user_metadata` 안에 있다.\n' +
      '- 값이 없는 계정도 있을 수 있으니 기본값을 정해 둔다.\n\n[확인 필요] 최종적으로 화면에 표시까지 완료했는지',
    code:
      EXAMPLE_JS +
      'const meta = user.user_metadata ?? {};\n' +
      'emailEl.textContent = user.email;\n' +
      "nameEl.textContent = meta.full_name ?? '이름 없음';\n" +
      'if (meta.avatar_url) avatarEl.src = meta.avatar_url;',
    link: 'https://supabase.com/docs/reference/javascript/auth-getuser',
    tech: ['JavaScript', 'HTML', 'Supabase'],
    tags: ['Supabase', 'MyPage', '사용자 정보', 'Google 로그인'],
    created: '2026-10-14 15:55:00',
  },
  {
    project: STOLINK,
    type: 'note',
    title: 'React·Express 없이 Vanilla JavaScript만 사용하는 개발 환경 조건',
    content:
      '## 조건\nStoLink는 Vanilla JavaScript만 사용해야 했고 React와 Express는 사용할 수 없었다.\n\n' +
      '인증과 사용자 정보는 브라우저의 JavaScript에서 Supabase를 사용해 처리했다.\n\n' +
      '[확인 필요] 이 조건 때문에 실제로 겪은 구조상의 불편이 있었다면 추가하기',
    code: '',
    link: 'https://supabase.com/docs/reference/javascript/introduction',
    tech: ['JavaScript', 'HTML', 'CSS', 'Supabase'],
    tags: ['Vanilla JavaScript', '개발 환경', '프로젝트 구조'],
    created: '2026-09-03 14:00:00',
  },

  // ---------------- 2026 글로벌 프로젝트 ----------------
  {
    project: GLOBAL,
    type: 'note',
    title: '2026 글로벌 프로젝트에서 Frontend 역할 담당',
    content: '## 역할\n2026 글로벌 프로젝트에서 Frontend 역할을 맡았다.\n\n화면 작업에는 HTML, CSS, JavaScript를 사용했다.',
    code: '',
    link: '',
    tech: ['HTML', 'CSS', 'JavaScript'],
    tags: ['Frontend', '팀 프로젝트', '역할 분담'],
    created: '2026-10-20 13:30:00',
  },
  {
    project: GLOBAL,
    type: 'note',
    title: 'API 연결 전에 JSON mock data 먼저 만들어 보기 (선생님 안내)',
    content:
      '## 상황\nAPI를 연결하기 전에 JSON mock data를 먼저 만들어 보라는 선생님의 안내를 받았다.\n\n' +
      '## 다시 볼 때\n- JSON의 키는 큰따옴표로 감싼다.\n- 마지막 항목 뒤의 쉼표와 주석은 허용되지 않는다.\n' +
      '- 화면에서 사용할 필드 이름과 JSON의 키를 맞춰 둔다.',
    code: EXAMPLE_JS + '[\n  { "id": 1, "title": "예시 항목" }\n]',
    link: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/JSON',
    tech: ['JSON', 'JavaScript'],
    tags: ['JSON', 'mock data', 'API', 'Frontend'],
    created: '2026-11-03 10:20:00',
  },
  {
    project: GLOBAL,
    type: 'note',
    title: "feat/3조 브랜치에 JSON 데이터 추가 후 'feat: json데이터 추가' 커밋",
    content:
      '## 진행한 작업\n1. `feat/3조` 브랜치에서 JSON 데이터를 추가했다.\n2. `feat: json데이터 추가` 메시지로 커밋했다.\n\n' +
      '## 다시 볼 때\n커밋 전에 현재 브랜치를 먼저 확인한다.',
    code: '# 같은 작업을 다시 할 때의 명령어 예시\ngit branch --show-current\ngit add <추가한 JSON 파일>\ngit commit -m "feat: json데이터 추가"',
    link: 'https://git-scm.com/docs/git-commit',
    tech: ['Git', 'GitHub', 'JSON'],
    tags: ['Git', 'GitHub', '브랜치', '커밋', 'JSON'],
    created: '2026-11-05 11:45:00',
  },

  // ---------------- SceneLog ----------------
  {
    project: SCENELOG,
    type: 'note',
    title: 'SceneLog MySQL 데이터 구조: users, content_types, records, emotions 등',
    content:
      '## 설계\nMySQL로 SceneLog의 데이터베이스를 설계했다. 데이터 구조에는 `scene_log`, `users`, `content_types`, `records`, `emotions`, `record_emotions` 등을 사용했다.\n\n' +
      '[확인 필요] 각 이름의 역할(DB 이름인지 테이블인지), 컬럼, 관계',
    code: '-- 구조 확인용 명령어\nSHOW DATABASES;\nSHOW TABLES;\nSHOW CREATE TABLE records;',
    link: 'https://dev.mysql.com/doc/refman/8.0/en/create-table.html',
    tech: ['MySQL'],
    tags: ['MySQL', '데이터베이스', '테이블 설계'],
    created: '2026-08-19 10:00:00',
  },
  {
    project: SCENELOG,
    type: 'note',
    title: '정규화와 3NF를 고려한 SceneLog 테이블 설계',
    content:
      '## 설계 기준\n데이터베이스 정규화와 3NF를 고려해 설계했다.\n\n' +
      '## 개념 정리\n- 1NF: 한 칸에는 값 하나만 둔다.\n- 2NF: 키의 일부에만 종속되는 컬럼을 분리한다.\n- 3NF: 키가 아닌 컬럼에 종속되는 컬럼을 분리한다.',
    code: '',
    link: 'https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html',
    tech: ['MySQL'],
    tags: ['정규화', '3NF', '데이터베이스', 'MySQL'],
    created: '2026-08-21 11:15:00',
  },
  {
    project: SCENELOG,
    type: 'note',
    title: 'SceneLog CRUD SQL 작성과 구현',
    content:
      '## 작업\nSceneLog의 CRUD SQL을 작성하고 구현했다.\n\n' +
      '- Create: `INSERT`\n- Read: `SELECT`\n- Update: `UPDATE`\n- Delete: `DELETE`\n\n' +
      '`UPDATE`와 `DELETE`는 실행 전에 `WHERE` 조건을 꼭 확인한다.',
    code:
      EXAMPLE_SQL +
      "INSERT INTO records (user_id, title) VALUES (?, ?);\n" +
      'SELECT * FROM records WHERE user_id = ?;\n' +
      'UPDATE records SET title = ? WHERE record_id = ? AND user_id = ?;\n' +
      'DELETE FROM records WHERE record_id = ? AND user_id = ?;',
    link: 'https://dev.mysql.com/doc/refman/8.0/en/sql-data-manipulation-statements.html',
    tech: ['MySQL'],
    tags: ['CRUD', 'SQL', 'MySQL', '데이터베이스'],
    created: '2026-08-26 14:40:00',
  },
  {
    project: SCENELOG,
    type: 'note',
    title: 'Node.js에서 MySQL 데이터 처리하기',
    content:
      '## 작업\nSceneLog에서 Node.js와 MySQL을 이용해 데이터를 처리했다.\n\n' +
      '## 다시 볼 때\n사용자 입력은 SQL 문자열에 직접 이어 붙이지 않고 `?` 자리표시자로 전달한다.\n\n[확인 필요] 실제 사용한 MySQL 라이브러리',
    code:
      EXAMPLE_JS +
      "// mysql2/promise를 사용하는 경우\nconst [rows] = await pool.query('SELECT * FROM records WHERE user_id = ?', [userId]);",
    link: 'https://sidorares.github.io/node-mysql2/docs',
    tech: ['Node.js', 'MySQL', 'JavaScript'],
    tags: ['Node.js', 'MySQL', 'CRUD', '데이터베이스'],
    created: '2026-09-01 13:25:00',
  },
  {
    project: SCENELOG,
    type: 'note',
    title: '비밀번호는 원문 대신 bcrypt 해시로 저장',
    content:
      '## 방식\n비밀번호를 저장할 때 bcrypt 해시를 사용한다.\n\n' +
      '- 저장할 때: `hash`로 만든 값을 저장한다.\n- 로그인할 때: `compare`로 입력값과 저장된 해시를 비교한다.\n' +
      '- 해시는 복호화하는 값이 아니다.',
    code:
      EXAMPLE_JS +
      'const passwordHash = await bcrypt.hash(password, 10);\n' +
      'const isMatch = await bcrypt.compare(inputPassword, passwordHash);',
    link: 'https://www.npmjs.com/package/bcrypt',
    tech: ['Node.js', 'bcrypt', 'MySQL'],
    tags: ['bcrypt', '비밀번호', '보안', '로그인'],
    created: '2026-09-04 15:50:00',
  },
];

async function main() {
  const [[user]] = await pool.query('SELECT user_id FROM users WHERE email = ?', [EMAIL]);
  if (!user) throw new Error('가입된 계정이 없습니다. 앱에서 먼저 회원가입하세요.');
  const userId = user.user_id;

  let added = 0;
  let skipped = 0;
  for (const r of records) {
    const [exist] = await pool.query('SELECT 1 FROM records WHERE user_id = ? AND title = ?', [userId, r.title]);
    if (exist.length > 0) {
      skipped++;
      continue;
    }
    await pool.query('INSERT IGNORE INTO projects (user_id, name) VALUES (?, ?)', [userId, r.project]);
    const [[project]] = await pool.query('SELECT project_id FROM projects WHERE user_id = ? AND name = ?', [userId, r.project]);

    // 앱과 같은 저장 함수를 써서 태그/기술 스택 연결 규칙을 그대로 따른다.
    // 노트는 앱의 입력 화면처럼 "내용"을 solution 에 저장하고 원인/에러 메시지는 비운다.
    const { record_id: recordId } = await createRecord(userId, {
      project_id: project.project_id,
      record_type: r.type,
      title: r.title,
      error_message: r.error_message || '',
      cause: r.cause || '',
      solution: r.type === 'note' ? r.content : r.solution,
      code_snippet: r.code,
      reference_link: r.link,
      is_resolved: !!r.resolved,
      is_public: false,
      tags: r.tags,
      tech_stacks: r.tech,
    });
    await pool.query('UPDATE records SET created_at = ?, updated_at = ? WHERE record_id = ?', [r.created, r.created, recordId]);

    for (const [at, memo] of r.encounters || []) {
      await pool.query('INSERT INTO encounters (record_id, encountered_at, memo) VALUES (?, ?, ?)', [recordId, at, memo]);
    }
    added++;
  }
  console.log(`추가 ${added}건, 건너뜀 ${skipped}건`);
}

try {
  await main();
} finally {
  await pool.end();
}
