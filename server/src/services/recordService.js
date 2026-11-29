// 에러 기록(+태그, 다시 만남)의 SQL 을 모아 둔 파일.
// 권한 규칙 (커뮤니티 기능 추가 후):
//   - 조회(목록/상세) : 본인 기록(공개/비공개 모두) + 다른 사용자의 전체공개(is_public = TRUE) 기록
//   - 게스트 조회     : 전체공개 기록만
//   - 수정/삭제/다시 만남 : WHERE 에 user_id = ? 를 항상 같이 걸어서 본인 기록만
// 즉 "남의 비공개 기록"은 어떤 경로(목록, 검색, URL 직접 입력)로도 SQL 결과에 나오지 않는다.
import { pool } from "../db/pool.js";
import { httpError } from "../middleware/errorHandler.js";

// record_type 은 'error' | 'note' 둘 중 하나만 허용한다 (그 외 값은 전부 'error' 로 취급)
function normalizeRecordType(value) {
  return value === "note" ? "note" : "error";
}

// 내 기록 페이지용 목록 (GET /api/records/mine): 로그인한 사용자 본인의 기록만 (공개/비공개 모두).
// filters.visibility 로 'public'(전체공개만) | 'private'(나만보기만) 필터도 받는다. 값이 없으면 둘 다.
export async function listRecords(userId, filters = {}) {
  // 접근 범위 조건: "작성자가 나인 기록" 하나뿐이라, 다른 사용자의 기록은 공개 여부와 상관없이 절대 섞이지 않는다
  const where = ["r.user_id = ?"];
  const params = [userId];
  if (filters.visibility === "public" || filters.visibility === "private") {
    where.push("r.is_public = ?");
    // 쿼리스트링은 문자열이라 'public' → true, 'private' → false 로 바꿔서 BOOLEAN 컬럼과 비교한다
    params.push(filters.visibility === "public");
  }
  // 나머지 필터(q, tag, tech, type, project, resolved)와 실제 SELECT 는 홈 피드와 똑같아서 공통 함수에 맡긴다
  return queryRecordList(userId, where, params, filters);
}

// 홈 화면용 목록 (GET /api/records): 내 기록(공개/비공개 전부) + 다른 사용자의 전체공개 기록.
// 게스트(userId 없음)는 전체공개 기록만 본다.
export async function listFeedRecords(userId, filters = {}) {
  // 프로젝트 필터는 화면의 "내 프로젝트" 목록에서 고르는 것이라 내 기록에만 의미가 있다.
  // (남의 기록은 남의 프로젝트에 속해 있어서, 내 프로젝트 id 로 걸러 봐야 섞일 일도 없고 "미분류"만 이상하게 섞인다)
  // 그래서 프로젝트를 골랐으면 내 기록 목록으로 대신 처리하고, 프로젝트가 없는 게스트에게는 빈 목록을 준다.
  if (filters.project) return userId ? listRecords(userId, filters) : [];

  // 접근 범위 조건. 괄호로 꼭 묶어야 한다 — 뒤에 AND 로 붙는 필터 조건들과 섞일 때
  // "A OR B AND C" 는 "A OR (B AND C)" 로 해석돼서, 필터가 내 기록에는 안 걸리는 버그가 생긴다.
  //   로그인: (작성자가 나) 또는 (전체공개)  → 남의 비공개 기록은 두 조건 모두 거짓이라 제외된다
  //   게스트: 전체공개만
  const where = userId
    ? ["(r.user_id = ? OR r.is_public = TRUE)"]
    : ["r.is_public = TRUE"];
  const params = userId ? [userId] : [];
  return queryRecordList(userId, where, params, filters);
}

// 목록 + 검색 공통 쿼리. listRecords / listFeedRecords 가 같이 쓴다.
// where/params 에는 호출한 쪽이 정한 "누구의 기록을 볼 수 있는가"(접근 범위) 조건이 미리 들어 있고,
// 여기서는 그 뒤에 검색/필터 조건만 AND 로 덧붙인다. (그래서 검색을 해도 접근 범위를 벗어난 기록은 나올 수 없다)
// viewerId 는 지금 보고 있는 사용자 id(게스트면 undefined) — 각 기록이 "내 기록"인지(is_mine) 계산하는 데 쓴다.
// q: 키워드, tag: 태그 이름, tech: 기술 스택 이름, type: 'error' | 'note',
// project: 프로젝트 id ('none' 이면 미분류), resolved: 'true' | 'false' (해결 여부 필터)
async function queryRecordList(
  viewerId,
  where,
  params,
  { q, tag, tech, type, project, resolved },
) {
  // where 는 SQL 의 WHERE 뒤에 AND 로 이어 붙일 조건 문자열들, params 는 그 조건의 ? 자리에
  // 순서대로 들어갈 실제 값들이다. 쿼리 파라미터가 있을 때만 조건을 추가해서,
  // "검색어 없이 태그만으로 필터링" 같은 조합이 전부 자연스럽게 된다.
  if (type === "error" || type === "note") {
    where.push("r.record_type = ?");
    params.push(type);
  }
  if (project === "none") {
    where.push("r.project_id IS NULL"); // 미분류: 어떤 프로젝트에도 안 속한 기록만
  } else if (project) {
    where.push("r.project_id = ?");
    params.push(project);
  }
  if (q) {
    // 제목/에러메시지/원인/해결방법/프로젝트명/태그/기술 스택 중 하나라도 검색어를 포함하면 매치.
    // LIKE '%검색어%' 는 양쪽에 와일드카드를 둬서 "어디에 있든" 찾는다 (인덱스는 못 타지만 기록 수가 적어 괜찮음)
    //   - 제목~해결방법: records 테이블의 컬럼이라 바로 비교한다
    //   - 프로젝트명: 아래 SELECT 에서 LEFT JOIN 해 둔 projects(p)의 name 과 비교한다
    //     (미분류 기록은 p.name 이 NULL 이라 LIKE 결과가 거짓 → 다른 항목에서 맞으면 여전히 검색된다)
    //   - 태그/기술 스택: 다대다 연결 테이블이라, 아래 tag/tech 필터와 같은 EXISTS 방식으로
    //     "이 기록에 붙은 태그(기술 스택) 중 이름에 검색어가 들어간 게 하나라도 있는가"를 확인한다.
    //     tag/tech 필터는 정확히 일치(=), 여기는 부분 일치(LIKE)라는 점이 다르다.
    //     서브쿼리 별칭(rt3, t3...)을 아래 필터의 rt2, t2 와 다르게 지은 건 같은 쿼리 안에서 이름이 겹치지 않게 하려는 것.
    // 전체를 괄호로 묶어야 OR 들이 앞뒤의 AND(접근 범위 조건)와 섞이지 않는다 — 안 묶으면 남의 비공개 기록이 검색될 수 있다.
    where.push(`(r.title LIKE ? OR r.error_message LIKE ? OR r.cause LIKE ? OR r.solution LIKE ? OR p.name LIKE ?
      OR EXISTS (SELECT 1 FROM record_tags rt3 JOIN tags t3 ON t3.tag_id = rt3.tag_id
                  WHERE rt3.record_id = r.record_id AND t3.name LIKE ?)
      OR EXISTS (SELECT 1 FROM record_tech_stacks rts3 JOIN tech_stacks ts3 ON ts3.tech_stack_id = rts3.tech_stack_id
                  WHERE rts3.record_id = r.record_id AND ts3.name LIKE ?))`);
    const like = `%${q}%`;
    // 위 조건에 ? 가 7개 있으므로 같은 값을 7번 순서대로 넣어 준다
    params.push(like, like, like, like, like, like, like);
  }
  if (tag) {
    // "이 기록에 연결된 태그들 중에 이름이 일치하는 게 하나라도 있는가"를 EXISTS 로 확인한다.
    // 서브쿼리 결과 자체는 안 쓰고 있다/없다만 보기 때문에 EXISTS 가 JOIN 보다 더 명확하고 빠르다.
    where.push(`EXISTS (
      SELECT 1 FROM record_tags rt2 JOIN tags t2 ON t2.tag_id = rt2.tag_id
      WHERE rt2.record_id = r.record_id AND t2.name = ?)`);
    params.push(tag);
  }
  if (tech) {
    // 기술 스택도 태그와 완전히 같은 방식(별도의 다대다 연결 테이블 + EXISTS)으로 필터링한다
    where.push(`EXISTS (
      SELECT 1 FROM record_tech_stacks rts2 JOIN tech_stacks ts2 ON ts2.tech_stack_id = rts2.tech_stack_id
      WHERE rts2.record_id = r.record_id AND ts2.name = ?)`);
    params.push(tech);
  }
  if (resolved === "true" || resolved === "false") {
    where.push("r.is_resolved = ?");
    params.push(resolved === "true"); // 쿼리스트링은 문자열이라 'true' 를 진짜 boolean 으로 바꿔준다
  }

  // 목록 화면에는 본문 전체가 아니라 카드에 보여줄 요약 정보만 필요하다.
  // encounter_count/tags/tech_stacks 는 메인 쿼리에 JOIN 하면 행이 여러 개로 늘어나(곱해져)
  // 집계가 꼬이기 쉬우므로, 각각 독립된 서브쿼리(괄호 안의 작은 SELECT)로 한 줄씩 계산해 둔다.
  // 커뮤니티 기능으로 추가된 컬럼:
  //   - r.user_id      : 이 기록이 "내 기록"인지(is_mine) 판단하는 데 쓴다
  //   - r.is_public    : 카드에 🌐 전체공개 / 🔒 나만보기 배지를 그리는 데 쓴다
  //   - author_nickname: 남의 기록 카드에 작성자 닉네임을 보여주려고 users 를 JOIN 해서 가져온다
  //     (모든 기록은 반드시 작성자가 있으므로 LEFT JOIN 이 아니라 일반 JOIN 이어도 빠지는 행이 없다.
  //      이메일 같은 다른 회원 정보는 SELECT 하지 않아서 화면에 노출되지 않는다)
  const [rows] = await pool.query(
    `SELECT r.record_id, r.user_id, r.title, r.record_type, r.is_resolved, r.is_public, r.created_at, r.project_id,
            p.name AS project_name, u.nickname AS author_nickname,
            (SELECT COUNT(*) FROM encounters e WHERE e.record_id = r.record_id) AS encounter_count,
            (SELECT GROUP_CONCAT(t.name) FROM record_tags rt JOIN tags t ON t.tag_id = rt.tag_id WHERE rt.record_id = r.record_id) AS tags,
            (SELECT GROUP_CONCAT(ts.name) FROM record_tech_stacks rts JOIN tech_stacks ts ON ts.tech_stack_id = rts.tech_stack_id WHERE rts.record_id = r.record_id) AS tech_stacks
       FROM records r
       LEFT JOIN projects p ON p.project_id = r.project_id
       JOIN users u ON u.user_id = r.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY r.created_at DESC`,
    params,
  );
  // GROUP_CONCAT 결과는 "react,node.js" 같은 콤마로 이어진 문자열 하나로 온다.
  // 태그/기술스택이 하나도 없으면 NULL 이 오므로, 그 경우엔 빈 배열로 바꿔서 돌려준다.
  return rows.map((r) => ({
    ...r,
    // 화면이 "수정 버튼을 보여줄지", "작성자 닉네임을 보여줄지" 등을 정할 수 있게
    // 서버가 미리 "이 기록이 지금 보는 사람의 것인지"를 계산해서 붙여 준다
    is_mine: isOwner(viewerId, r.user_id),
    tags: r.tags ? r.tags.split(",") : [],
    tech_stacks: r.tech_stacks ? r.tech_stacks.split(",") : [],
  }));
}

// viewerId(지금 보고 있는 사용자)가 ownerId(기록 작성자)와 같은 사람인지 확인한다.
// - viewerId 가 null/undefined 면 게스트라서 무조건 false.
// - JWT 에서 꺼낸 userId 와 DB 의 user_id 가 혹시 하나는 문자열, 하나는 숫자일 수 있어서
//   Number() 로 둘 다 숫자로 맞춘 뒤 비교한다 (=== 는 타입까지 같아야 true 이기 때문).
function isOwner(viewerId, ownerId) {
  return viewerId != null && Number(viewerId) === Number(ownerId);
}

// 상세 화면용: 목록과 달리 본문 전체(error_message, cause, solution, code_snippet 등)와
// 태그/기술스택/다시만남 기록을 전부 따로 조회해서 하나의 객체로 합쳐 돌려준다.
// 작성자 본인이거나 전체공개 기록일 때만 볼 수 있다 (viewerId 가 없으면 게스트).
// 수정 화면(edit.html)도 이 API 로 기존 값을 불러오지만, 거기서는 is_mine 이 false 면 폼을 열지 않고,
// 실제 저장(updateRecord)은 user_id 조건으로 한 번 더 막기 때문에 남의 기록이 수정될 일은 없다.
export async function getRecord(viewerId, recordId) {
  // r.* 로 records 테이블의 모든 컬럼을 그대로 가져온다 (목록 조회와 달리 축약하지 않음).
  // 예전에는 WHERE 에 user_id 도 같이 걸었지만, 이제 남의 공개 기록도 볼 수 있어야 하므로
  // 일단 id 로만 찾은 뒤, 아래에서 "볼 수 있는 기록인지"를 따로 검사한다.
  const [rows] = await pool.query(
    `SELECT r.*, p.name AS project_name, u.nickname AS author_nickname FROM records r
      LEFT JOIN projects p ON p.project_id = r.project_id
      JOIN users u ON u.user_id = r.user_id
     WHERE r.record_id = ?`,
    [recordId],
  );
  const record = rows[0]; // 없는 id 면 undefined
  const mine = record && isOwner(viewerId, record.user_id);
  // 볼 수 없는 경우: 1) 기록이 아예 없거나  2) 내 기록도 아니고 전체공개도 아닌 경우(= 남의 비공개 기록).
  // 2번도 403(권한 없음) 대신 1번과 똑같이 404 로 응답한다 — 403 을 주면 "이 id 의 비공개 기록이 존재한다"는
  // 사실 자체가 드러나기 때문에, 존재 여부조차 숨긴다 (URL 의 id 를 하나씩 바꿔 가며 추측해도 알 수 없다).
  if (!record || (!mine && !record.is_public))
    throw httpError(404, "기록을 찾을 수 없습니다.");

  const [tags] = await pool.query(
    `SELECT t.name FROM record_tags rt JOIN tags t ON t.tag_id = rt.tag_id
      WHERE rt.record_id = ? ORDER BY t.name`,
    [recordId],
  );
  const [techStacks] = await pool.query(
    `SELECT ts.name FROM record_tech_stacks rts JOIN tech_stacks ts ON ts.tech_stack_id = rts.tech_stack_id
      WHERE rts.record_id = ? ORDER BY ts.name`,
    [recordId],
  );
  const [encounters] = await pool.query(
    "SELECT encounter_id, encountered_at, memo FROM encounters WHERE record_id = ? ORDER BY encountered_at DESC",
    [recordId],
  );
  // is_mine 을 같이 돌려줘서, 상세 화면이 작성자에게만 수정/삭제/"또 만났다" 버튼을 보여줄 수 있게 한다
  return {
    ...record,
    is_mine: mine,
    tags: tags.map((t) => t.name),
    tech_stacks: techStacks.map((t) => t.name),
    encounters,
  };
}

// 비슷한 과거 기록 추천. 제목/에러 메시지에서 뽑아낸 단어가 제목·에러 메시지에
// 많이 겹치는 기록일수록 위로 온다. (임베딩/형태소 분석 없이 쓸 수 있는 가장 단순한 방식)
export async function findSimilarRecords(userId, text, excludeRecordId) {
  // 입력 텍스트를 한글/영숫자가 아닌 문자(공백, 특수문자 등) 기준으로 쪼개서 "단어" 목록을 만든다.
  // Set 으로 중복 단어를 제거하고, 한 글자짜리는 너무 흔해서 의미가 없으니 2글자 이상만,
  // 쿼리가 너무 커지지 않게 최대 10개까지만 쓴다.
  const words = [
    ...new Set(
      (text || "").split(/[^0-9A-Za-z가-힣]+/).filter((w) => w.length >= 2),
    ),
  ].slice(0, 10);
  if (words.length === 0) return [];

  // 단어 하나당 "제목이나 에러메시지에 이 단어가 포함돼 있으면 1점, 아니면 0점"을 매기는
  // CASE 식을 만들고, 전부 더해서(match_score) 몇 개의 단어가 겹치는지를 점수로 쓴다.
  const matchExprs = words.map(
    () =>
      "(CASE WHEN (r.title LIKE ? OR r.error_message LIKE ?) THEN 1 ELSE 0 END)",
  );
  const matchParams = [];
  for (const w of words) matchParams.push(`%${w}%`, `%${w}%`); // CASE 식 하나당 ? 가 2개씩 필요

  const where = ["r.user_id = ?"];
  const whereParams = [userId];
  if (excludeRecordId) {
    // 수정 화면에서는 "지금 수정 중인 기록 자신"이 당연히 제목이 똑같이 겹치므로 제외해야 한다
    where.push("r.record_id != ?");
    whereParams.push(excludeRecordId);
  }

  const [rows] = await pool.query(
    `SELECT r.record_id, r.title, r.is_resolved,
            (${matchExprs.join(" + ")}) AS match_score
       FROM records r
      WHERE ${where.join(" AND ")}
      HAVING match_score > 0
      -- WHERE 절에서는 SELECT 에서 만든 match_score 별명을 아직 못 쓰기 때문에(계산 전이라서) HAVING 을 쓴다.
      -- 보통 HAVING 은 GROUP BY 뒤에 쓰지만, MySQL 은 이렇게 "별명으로 걸러내기" 용도로도 허용한다.
      ORDER BY match_score DESC, r.created_at DESC
      LIMIT 5`,
    [...matchParams, ...whereParams], // SELECT 절의 ? 들이 먼저 나오므로 matchParams 를 먼저 넣어야 한다
  );
  return rows;
}

// 태그 이름 목록을 기록에 연결한다. 없는 태그는 새로 만든다. (트랜잭션 안에서 호출)
// 패턴: 1) 기존 연결을 전부 지우고 2) 새로 받은 이름 목록으로 처음부터 다시 연결한다.
// "바뀐 것만 골라서 수정"하는 것보다 코드가 훨씬 단순해지는 대신, 매번 지우고 다시 쓰는 비용이 든다
async function saveTags(conn, userId, recordId, tagNames) {
  await conn.query("DELETE FROM record_tags WHERE record_id = ?", [recordId]);
  // trim 으로 공백 정리, Set 으로 중복 제거, filter(Boolean) 으로 빈 문자열 제거
  const names = [
    ...new Set((tagNames || []).map((n) => n.trim()).filter(Boolean)),
  ];
  for (const name of names) {
    // INSERT IGNORE: 이미 그 이름의 태그가 있으면(UNIQUE 제약 위반) 에러 내지 않고 그냥 넘어간다 —
    // "있으면 쓰고, 없으면 만든다(upsert)"를 INSERT + SELECT 두 단계로 흉내 낸 것.
    await conn.query("INSERT IGNORE INTO tags (user_id, name) VALUES (?, ?)", [
      userId,
      name,
    ]);
    const [[tag]] = await conn.query(
      "SELECT tag_id FROM tags WHERE user_id = ? AND name = ?",
      [userId, name],
    );
    await conn.query(
      "INSERT INTO record_tags (record_id, tag_id) VALUES (?, ?)",
      [recordId, tag.tag_id],
    );
  }
}

// 기술 스택 이름 목록을 기록에 연결한다. 없는 기술 스택은 새로 만든다. (트랜잭션 안에서 호출)
// saveTags 와 완전히 같은 패턴 — 기술 스택은 태그와 별도 테이블(tech_stacks)로 관리되기 때문에
// 로직을 그대로 복사해서 테이블 이름만 바꿔 썼다.
async function saveTechStacks(conn, userId, recordId, techNames) {
  await conn.query("DELETE FROM record_tech_stacks WHERE record_id = ?", [
    recordId,
  ]);
  const names = [
    ...new Set((techNames || []).map((n) => n.trim()).filter(Boolean)),
  ];
  for (const name of names) {
    await conn.query(
      "INSERT IGNORE INTO tech_stacks (user_id, name) VALUES (?, ?)",
      [userId, name],
    );
    const [[tech]] = await conn.query(
      "SELECT tech_stack_id FROM tech_stacks WHERE user_id = ? AND name = ?",
      [userId, name],
    );
    await conn.query(
      "INSERT INTO record_tech_stacks (record_id, tech_stack_id) VALUES (?, ?)",
      [recordId, tech.tech_stack_id],
    );
  }
}

// 기록 저장과 태그 저장은 한 묶음이어야 하므로 트랜잭션을 쓴다 (중간에 실패하면 전부 취소).
// work 는 "트랜잭션용 커넥션(conn)을 받아서 실제 쿼리들을 실행하는 함수"를 넘겨받는다.
// 예: 기록은 저장됐는데 태그 저장 중 에러가 나면, rollback 으로 기록 저장까지 통째로 취소된다.
async function withTransaction(work) {
  const conn = await pool.getConnection(); // 풀에서 커넥션 하나를 "빌려온다"
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit(); // 여기까지 문제없이 왔으면 전부 확정
    return result;
  } catch (err) {
    await conn.rollback(); // 중간에 실패하면 이 트랜잭션 안에서 한 변경을 전부 되돌린다
    throw err; // 에러는 호출한 쪽(컨트롤러 → errorHandler)이 계속 처리하도록 다시 던진다
  } finally {
    conn.release(); // 성공하든 실패하든 커넥션은 반드시 풀에 돌려줘야 한다 (안 하면 풀이 고갈됨)
  }
}

// project_id 가 왔으면 본인 소유 프로젝트가 맞는지 확인한다 (남의 프로젝트에 붙이는 것 방지).
// project_id 를 안 보냈거나 빈 값이면 "미분류"를 뜻하는 null 을 그대로 돌려준다.
async function resolveProjectId(conn, userId, projectId) {
  if (projectId === undefined || projectId === null || projectId === "")
    return null;
  const [rows] = await conn.query(
    "SELECT project_id FROM projects WHERE project_id = ? AND user_id = ?",
    [projectId, userId],
  );
  // 존재하지 않거나(오타/삭제됨) 남의 프로젝트 id 를 보냈으면 둘 다 rows.length === 0 이 된다 —
  // 이렇게 하면 "남의 프로젝트 id 를 추측해서 내 기록에 몰래 붙이는" 공격도 막을 수 있다.
  if (rows.length === 0) throw httpError(400, "유효하지 않은 프로젝트입니다.");
  return rows[0].project_id;
}

// 새 기록 생성. INSERT 한 뒤 바로 태그/기술스택도 연결해야 하므로 트랜잭션으로 묶는다.
export function createRecord(userId, body) {
  if (!body.title) throw httpError(400, "제목을 입력하세요.");
  return withTransaction(async (conn) => {
    const projectId = await resolveProjectId(conn, userId, body.project_id);
    // is_resolved: 새 기록 화면의 "해결 여부" ON/OFF 토글 값. !! 로 undefined 같은 값도 true/false 로 바꾼다.
    // is_public  : "공개 범위" 선택 값. 정확히 true 일 때만 전체공개로 저장하고, 값이 없거나("true" 같은 문자열 포함)
    //              애매한 값이면 전부 false(나만보기)로 저장한다 — 실수로 공개되는 것보다 비공개가 안전한 기본값이기 때문.
    const [result] = await conn.query(
      `INSERT INTO records (user_id, project_id, record_type, title, error_message, cause, solution, code_snippet, reference_link, is_resolved, is_public)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        projectId,
        normalizeRecordType(body.record_type),
        body.title,
        body.error_message,
        body.cause,
        body.solution,
        body.code_snippet,
        body.reference_link,
        !!body.is_resolved,
        body.is_public === true,
      ],
    );
    // result.insertId: 방금 INSERT 된 행의 record_id (AUTO_INCREMENT 값)
    await saveTags(conn, userId, result.insertId, body.tags);
    await saveTechStacks(conn, userId, result.insertId, body.tech_stacks);
    return { record_id: result.insertId };
  });
}

// 기록 수정. 부분 수정이 아니라 폼에 있는 값 전체로 덮어쓴다 (프론트에서 항상 전체 필드를 보냄).
export function updateRecord(userId, recordId, body) {
  if (!body.title) throw httpError(400, "제목을 입력하세요.");
  return withTransaction(async (conn) => {
    const projectId = await resolveProjectId(conn, userId, body.project_id);
    // is_resolved / is_public 은 createRecord 와 같은 규칙으로 저장한다 (위 주석 참고).
    // 수정 화면에서 공개 범위를 바꾸면 여기서 is_public 이 바뀌고, 그 즉시 홈 피드/상세 조회 권한에 반영된다.
    // WHERE 에 user_id = ? 를 같이 걸어서, 남의 기록(전체공개여도)은 절대 수정되지 않는다.
    const [result] = await conn.query(
      `UPDATE records SET title = ?, record_type = ?, error_message = ?, cause = ?, solution = ?, code_snippet = ?, reference_link = ?, is_resolved = ?, is_public = ?, project_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE record_id = ? AND user_id = ?`,
      [
        body.title,
        normalizeRecordType(body.record_type),
        body.error_message,
        body.cause,
        body.solution,
        body.code_snippet,
        body.reference_link,
        !!body.is_resolved,
        body.is_public === true,
        projectId,
        recordId,
        userId,
      ],
    );
    // affectedRows === 0 은 "조건(record_id + user_id)에 맞는 행이 없었다"는 뜻 —
    // 존재하지 않는 기록이거나, 존재해도 내 기록이 아니라서 WHERE 조건에 안 걸린 경우다.
    if (result.affectedRows === 0)
      throw httpError(404, "기록을 찾을 수 없습니다.");
    await saveTags(conn, userId, recordId, body.tags);
    await saveTechStacks(conn, userId, recordId, body.tech_stacks);
    return { record_id: Number(recordId) }; // recordId 는 req.params.id 라 원래 문자열이다
  });
}

export async function deleteRecord(userId, recordId) {
  // record_tags / record_tech_stacks / encounters 는 schema.sql 에서 ON DELETE CASCADE 로
  // 걸려 있어서, records 행 하나만 지워도 거기 딸린 연결 데이터가 DB 가 알아서 같이 지워준다.
  const [result] = await pool.query(
    "DELETE FROM records WHERE record_id = ? AND user_id = ?",
    [recordId, userId],
  );
  if (result.affectedRows === 0)
    throw httpError(404, "기록을 찾을 수 없습니다.");
}

// "또 만났다" 한 번 기록. 기록 자체는 안 바꾸고 encounters 테이블에 행 하나를 추가할 뿐이다 —
// 그래서 "몇 번 만났는지"는 저장해 둔 숫자가 아니라 매번 COUNT(*) 로 센다 (listRecords, getRecord 참고).
export async function addEncounter(userId, recordId, memo) {
  // memo 컬럼은 VARCHAR(255) 라서, DB 에러가 나기 전에 안내 메시지로 막는다
  if (memo && memo.length > 255)
    throw httpError(400, "메모는 255자까지 입력할 수 있습니다.");
  // 본인 기록인지 확인한다 — 존재/권한 검증 용도.
  // getRecord 는 이제 남의 전체공개 기록도 통과시키기 때문에 여기서는 쓰지 않고,
  // record_id + user_id 를 같이 조건으로 건 쿼리로 "내 기록"인 경우만 통과시킨다.
  // (남의 공개 기록에 "또 만났다"를 누르면 그 사람의 통계가 바뀌어 버리므로 막는다. 결과가 없으면 404)
  const [rows] = await pool.query(
    "SELECT 1 FROM records WHERE record_id = ? AND user_id = ?",
    [recordId, userId],
  );
  if (rows.length === 0) throw httpError(404, "기록을 찾을 수 없습니다.");
  await pool.query("INSERT INTO encounters (record_id, memo) VALUES (?, ?)", [
    recordId,
    memo || null,
  ]);
}
