// 게스트(로그인 안 한) 모드에서 기록을 완전히 만들고 보고 수정·삭제하는 저장소.
// 서버 대신 이 브라우저의 localStorage 에 저장한다. 나중에 로그인하면 syncGuestRecordsToServer 로 전부 계정에 옮긴다.
const KEY = 'dejabug_guest_records'
const PROJECTS_KEY = 'dejabug_guest_projects'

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

function withProjectName(record, projects) {
  const project = projects.find((p) => p.project_id === record.project_id)
  return { ...record, project_name: project ? project.name : null }
}

export function listGuestRecords({ q, tag, tech, type, project, resolved } = {}) {
  let records = readAll()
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
    records = records.filter((r) =>
      [r.title, r.error_message, r.cause, r.solution].some((v) => (v || '').toLowerCase().includes(needle))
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
  const projects = readProjects()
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
export function findSimilarGuestRecords(text, excludeId) {
  const words = [...new Set((text || '').split(/[^0-9A-Za-z가-힣]+/).filter((w) => w.length >= 2))].slice(0, 10)
  if (words.length === 0) return []

  return readAll()
    .filter((r) => r.record_id !== excludeId)
    .map((r) => {
      const haystack = `${r.title} ${r.error_message}`.toLowerCase()
      const match_score = words.reduce((acc, w) => acc + (haystack.includes(w.toLowerCase()) ? 1 : 0), 0)
      return { record_id: r.record_id, title: r.title, is_resolved: r.is_resolved, match_score }
    })
    .filter((r) => r.match_score > 0)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, 5)
}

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
  }
  writeAll(records)
  return records[idx]
}

export function deleteGuestRecord(id) {
  writeAll(readAll().filter((r) => r.record_id !== id))
}

export function addGuestEncounter(id) {
  const records = readAll()
  const record = records.find((r) => r.record_id === id)
  if (!record) throw new Error('게스트 기록을 찾을 수 없습니다.')
  record.encounters.unshift({ encounter_id: `enc-${Date.now()}`, encountered_at: new Date().toISOString() })
  writeAll(records)
  return withProjectName({ ...record, record_type: record.record_type || 'error', tech_stacks: record.tech_stacks || [] }, readProjects())
}

export function countGuestRecords() {
  return readAll().length
}

export function hasGuestRecords() {
  return countGuestRecords() > 0
}

// 로그인/회원가입 직후 호출: 게스트로 만든 기록을 전부 서버(내 계정)로 옮기고 로컬 저장소는 비운다.
// request 는 api.js 의 request 함수를 그대로 받는다 (토큰이 이미 저장된 뒤에 호출해야 한다).
export async function syncGuestRecordsToServer(request) {
  const records = readAll()
  const guestProjects = readProjects()
  let serverProjects = null
  const serverProjectIdByGuestId = {}

  // 게스트 프로젝트 이름과 같은 서버 프로젝트가 있으면 재사용하고, 없으면 새로 만든다
  async function resolveServerProjectId(guestProjectId) {
    if (!guestProjectId) return null
    if (serverProjectIdByGuestId[guestProjectId]) return serverProjectIdByGuestId[guestProjectId]
    const guestProject = guestProjects.find((p) => p.project_id === guestProjectId)
    if (!guestProject) return null

    if (!serverProjects) serverProjects = await request('/projects')
    let match = serverProjects.find((p) => p.name === guestProject.name)
    if (!match) {
      match = await request('/projects', { method: 'POST', body: { name: guestProject.name } })
      serverProjects.push(match)
    }
    serverProjectIdByGuestId[guestProjectId] = match.project_id
    return match.project_id
  }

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
    for (const _ of r.encounters) {
      await request(`/records/${saved.record_id}/encounters`, { method: 'POST', body: {} })
    }
  }
  writeAll([])
  writeProjects([])
  return records.length
}
