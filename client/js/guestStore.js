// 게스트(로그인 안 한) 모드에서 기록을 완전히 만들고 보고 수정·삭제하는 저장소.
// 서버 대신 이 브라우저의 localStorage 에 저장한다. 나중에 로그인하면 syncGuestRecordsToServer 로 전부 계정에 옮긴다.
const KEY = 'dejabug_guest_records'
const PROJECTS_KEY = 'dejabug_guest_projects'

// localStorage 에는 문자열만 저장되므로 JSON.stringify/parse 로 배열을 직렬화한다.
// 처음 쓰는 브라우저거나 값이 깨져 있으면(JSON.parse 실패) 그냥 빈 배열로 취급한다.
function readAll() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function writeAll(records) {
  localStorage.setItem(KEY, JSON.stringify(records))
}

// 게스트 프로젝트 목록도 기록과 똑같은 방식(JSON 직렬화)으로 저장한다
function readProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROJECTS_KEY))
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function writeProjects(projects) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
}

// 서버는 record_id 를 AUTO_INCREMENT 숫자로 주지만, 게스트 기록은 서버를 거치지 않으므로
// 여기서 직접 고유 id 를 만든다. "guest-" 접두사가 숫자 id 와 절대 겹치지 않게 해 준다.
function makeId() {
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

// 서버 기록의 record_id 는 숫자라서, "guest-" 로 시작하면 게스트 기록으로 구분한다
export function isGuestId(id) {
  return typeof id === 'string' && id.startsWith('guest-')
}

export function listGuestProjects() {
  return readProjects().sort((a, b) => a.name.localeCompare(b.name))
}

// 새 게스트 프로젝트를 만든다. 서버 쪽 projectService.createProject 와 같은 규칙(이름 필수,
// 중복 이름 금지)을 로컬에서도 그대로 지켜서, 나중에 서버로 동기화할 때 모양이 일치하게 한다.
export function createGuestProject(name) {
  const trimmed = (name || '').trim()
  if (!trimmed) throw new Error('프로젝트 이름을 입력하세요.')
  const projects = readProjects()
  if (projects.some((p) => p.name === trimmed)) throw new Error('이미 있는 프로젝트 이름입니다.')
  const project = { project_id: makeId(), name: trimmed }
  projects.push(project)
  writeProjects(projects)
  return project
}

// 기록에는 project_id 만 들어 있으므로, 화면에 보여줄 프로젝트 "이름"을 매번 찾아서 끼워 넣는다.
// 서버 쪽은 SQL JOIN 으로 이걸 하고, 게스트 쪽은 이 함수가 그 역할을 대신한다.
function withProjectName(record, projects) {
  const project = projects.find((p) => p.project_id === record.project_id)
  return { ...record, project_name: project ? project.name : null }
}

// 게스트 기록 목록 + 검색/필터. 서버의 GET /api/records 와 같은 파라미터를 받아서
// 똑같이 동작하도록 만들었다 (메모리에서 직접 filter 하는 것 빼고는 로직이 동일).
export function listGuestRecords({ q, tag, tech, type, project, resolved } = {}) {
  let records = readAll()
  const projects = readProjects()
  if (type === 'error' || type === 'note') {
    records = records.filter((r) => (r.record_type || 'error') === type)
  }
  if (project === 'none') {
    records = records.filter((r) => !r.project_id)
  } else if (project) {
    records = records.filter((r) => r.project_id === project)
  }
  if (q) {
    const needle = q.toLowerCase()
    // 서버 검색과 같은 범위: 제목/에러 메시지/원인/해결 방법/프로젝트명/태그/기술 스택
    records = records.filter((r) =>
      [r.title, r.error_message, r.cause, r.solution, withProjectName(r, projects).project_name, ...(r.tags || []), ...(r.tech_stacks || [])].some(
        (v) => (v || '').toLowerCase().includes(needle)
      )
    )
  }
  if (tag) {
    records = records.filter((r) => r.tags.includes(tag))
  }
  if (tech) {
    records = records.filter((r) => (r.tech_stacks || []).includes(tech))
  }
  if (resolved === 'true' || resolved === 'false') {
    records = records.filter((r) => r.is_resolved === (resolved === 'true'))
  }
  // record_type/tech_stacks 는 나중에 추가된 필드라, 그 전에 만들어 둔 게스트 기록에는
  // 아예 없을 수도 있다. `|| 'error'`, `|| []` 로 기본값을 채워서 옛날 데이터도 안 깨지게 한다.
  return records
    .map((r) =>
      withProjectName(
        { ...r, record_type: r.record_type || 'error', tech_stacks: r.tech_stacks || [], encounter_count: r.encounters.length },
        projects
      )
    )
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export function getGuestRecord(id) {
  const record = readAll().find((r) => r.record_id === id)
  if (!record) throw new Error('게스트 기록을 찾을 수 없습니다.')
  return withProjectName({ ...record, record_type: record.record_type || 'error', tech_stacks: record.tech_stacks || [] }, readProjects())
}

// 비슷한 과거 기록 추천 (게스트용). 서버 쪽 findSimilarRecords 와 같은 방식: 단어 겹침 개수로 점수를 매긴다.
// excludeId 는 수정 화면에서 "자기 자신"을 추천 목록에서 빼기 위한 것.
export function findSimilarGuestRecords(text, excludeId) {
  // 입력 텍스트를 한글/영숫자 기준으로 쪼개서 "단어" 목록을 만든다. 너무 짧은 단어(1글자)는
  // 거의 모든 글에 끼어 있어서 의미 없는 매칭을 만들기 쉬우므로 2글자 이상만 쓴다.
  const words = [...new Set((text || '').split(/[^0-9A-Za-z가-힣]+/).filter((w) => w.length >= 2))].slice(0, 10)
  if (words.length === 0) return []

  return readAll()
    .filter((r) => r.record_id !== excludeId)
    .map((r) => {
      const haystack = `${r.title} ${r.error_message}`.toLowerCase()
      // 입력한 단어 중 몇 개가 이 기록의 제목/에러 메시지에 들어있는지 세서 점수로 쓴다
      const match_score = words.reduce((acc, w) => acc + (haystack.includes(w.toLowerCase()) ? 1 : 0), 0)
      return { record_id: r.record_id, title: r.title, is_resolved: r.is_resolved, match_score }
    })
    .filter((r) => r.match_score > 0) // 한 단어도 안 겹치면 추천할 이유가 없다
    .sort((a, b) => b.match_score - a.match_score) // 점수가 높은(많이 겹치는) 순서로
    .slice(0, 5)
}

// 새 게스트 기록을 만든다. body 는 작성 폼에서 그대로 넘어온 값인데, 서버로 보낼 때와
// 똑같은 모양(project_id, record_type, tags, tech_stacks 등)을 쓰기 때문에
// 나중에 syncGuestRecordsToServer 에서 거의 그대로 POST /records 에 재사용할 수 있다.
export function createGuestRecord(body) {
  const records = readAll()
  const record = {
    record_id: makeId(),
    project_id: body.project_id || null,
    record_type: body.record_type === 'note' ? 'note' : 'error',
    title: body.title,
    error_message: body.error_message || '',
    cause: body.cause || '',
    solution: body.solution || '',
    code_snippet: body.code_snippet || '',
    reference_link: body.reference_link || '',
    is_resolved: !!body.is_resolved,
    tags: body.tags || [],
    tech_stacks: body.tech_stacks || [],
    encounters: [],
    created_at: new Date().toISOString(),
  }
  record.updated_at = record.created_at
  records.push(record)
  writeAll(records)
  return record
}

export function updateGuestRecord(id, body) {
  const records = readAll()
  const idx = records.findIndex((r) => r.record_id === id)
  if (idx === -1) throw new Error('게스트 기록을 찾을 수 없습니다.')
  records[idx] = {
    ...records[idx],
    project_id: body.project_id || null,
    record_type: body.record_type === 'note' ? 'note' : 'error',
    title: body.title,
    error_message: body.error_message || '',
    cause: body.cause || '',
    solution: body.solution || '',
    code_snippet: body.code_snippet || '',
    reference_link: body.reference_link || '',
    is_resolved: !!body.is_resolved,
    tags: body.tags || [],
    tech_stacks: body.tech_stacks || [],
    updated_at: new Date().toISOString(),
  }
  writeAll(records)
  return records[idx]
}

export function deleteGuestRecord(id) {
  writeAll(readAll().filter((r) => r.record_id !== id))
}

// "또 만났다" 버튼: 이 기록의 encounters 배열 맨 앞에 새 항목을 하나 추가하고 저장한다.
// (서버 쪽은 별도의 encounters 테이블에 INSERT 하지만, 게스트 쪽은 기록 객체 안에
// 배열로 직접 들고 있다는 점만 다르고 "횟수 = 배열 길이"로 세는 방식은 동일하다)
export function addGuestEncounter(id, memo) {
  const records = readAll()
  const record = records.find((r) => r.record_id === id)
  if (!record) throw new Error('게스트 기록을 찾을 수 없습니다.')
  record.encounters.unshift({ encounter_id: `enc-${Date.now()}`, encountered_at: new Date().toISOString(), memo: memo || null })
  writeAll(records)
  return withProjectName({ ...record, record_type: record.record_type || 'error', tech_stacks: record.tech_stacks || [] }, readProjects())
}

export function countGuestRecords() {
  return readAll().length
}

// 로그인/회원가입 직후 호출: 게스트로 만든 기록을 전부 서버(내 계정)로 옮기고 로컬 저장소는 비운다.
// request 는 api.js 의 request 함수를 그대로 받는다 (토큰이 이미 저장된 뒤에 호출해야 한다).
export async function syncGuestRecordsToServer(request) {
  const records = readAll()
  const guestProjects = readProjects()
  let serverProjects = null
  const serverProjectIdByGuestId = {}

  // 게스트 project_id(문자열 "guest-...")는 서버에서 의미가 없으므로, 같은 이름의
  // 서버 프로젝트를 찾아서 그 숫자 id 로 바꿔치기한다. 없으면 새로 만든다.
  // serverProjectIdByGuestId 는 같은 프로젝트를 여러 기록이 쓸 때 중복 생성을 막는 캐시다.
  async function resolveServerProjectId(guestProjectId) {
    if (!guestProjectId) return null
    if (serverProjectIdByGuestId[guestProjectId]) return serverProjectIdByGuestId[guestProjectId]
    const guestProject = guestProjects.find((p) => p.project_id === guestProjectId)
    if (!guestProject) return null

    // 서버 프로젝트 목록은 한 번만 불러와서(serverProjects) 재사용한다
    if (!serverProjects) serverProjects = await request('/projects')
    let match = serverProjects.find((p) => p.name === guestProject.name)
    if (!match) {
      match = await request('/projects', { method: 'POST', body: { name: guestProject.name } })
      serverProjects.push(match) // 다음 기록이 같은 프로젝트를 또 찾을 때 다시 만들지 않도록 캐시에 추가
    }
    serverProjectIdByGuestId[guestProjectId] = match.project_id
    return match.project_id
  }

  // 게스트 기록을 하나씩 순서대로(for...of + await) 서버에 POST 한다.
  // Promise.all 로 한꺼번에 보내지 않는 이유: resolveServerProjectId 의 캐시/중복 생성 방지 로직이
  // "앞선 기록 처리가 끝난 뒤" 순서대로 진행되어야 안전하기 때문이다.
  for (const r of records) {
    const project_id = await resolveServerProjectId(r.project_id)
    const saved = await request('/records', {
      method: 'POST',
      body: {
        project_id,
        record_type: r.record_type || 'error',
        title: r.title,
        error_message: r.error_message,
        cause: r.cause,
        solution: r.solution,
        code_snippet: r.code_snippet,
        reference_link: r.reference_link,
        is_resolved: r.is_resolved,
        tags: r.tags,
        tech_stacks: r.tech_stacks || [],
      },
    })
    // 게스트일 때 쌓인 "또 만났다"를 메모와 함께 서버의 encounters 에 추가한다.
    // 배열은 최신순이라, 오래된 것부터 저장하려고 복사본을 뒤집어서 보낸다.
    for (const e of [...r.encounters].reverse()) {
      await request(`/records/${saved.record_id}/encounters`, { method: 'POST', body: { memo: e.memo } })
    }
  }
  // 전부 서버로 옮겼으니 이 브라우저에 남아 있던 게스트 데이터는 비운다
  writeAll([])
  writeProjects([])
  return records.length
}
