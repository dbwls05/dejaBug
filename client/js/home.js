// 기록 목록 + 키워드/태그 검색 화면.
// 로그인했으면 서버(계정)의 기록을, 안 했으면(게스트) 이 브라우저에 저장된 기록을 보여준다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { listGuestRecords } from './guestStore.js'
import { listProjects } from './projects.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
  guestNotice.innerHTML =
    '게스트 모드예요. 지금 보이는 기록은 이 브라우저에만 저장돼 있어요. <a href="login.html">로그인</a>하면 계정으로 옮겨서 다른 기기에서도 볼 수 있어요.'
}

const searchForm = document.getElementById('search-form')
const qInput = document.getElementById('q-input')
const techInput = document.getElementById('tech-input')
const tagInput = document.getElementById('tag-input')
const projectSelect = document.getElementById('project-select')
const typeSelect = document.getElementById('type-select')
const resolvedSelect = document.getElementById('resolved-select')
const errorText = document.getElementById('error-text')
const recordsGrid = document.getElementById('records-grid')
const emptyText = document.getElementById('empty-text')

// 프로젝트 목록을 "전체 프로젝트" / "미분류" 뒤에 채워 넣는다
listProjects().then((projects) => {
  for (const p of projects) {
    const option = document.createElement('option')
    option.value = p.project_id
    option.textContent = p.name
    projectSelect.append(option)
  }
})

const RESOLVED_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6 9 17l-5-5" stroke="var(--success)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'
const OPEN_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" stroke="var(--warning)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'

function renderCard(r) {
  const isNote = r.record_type === 'note'
  const card = document.createElement('div')
  card.className = `db-card ${isNote ? 'db-card-note' : r.is_resolved ? 'db-card-resolved' : 'db-card-open'}`
  card.setAttribute('role', 'link')
  card.setAttribute('tabindex', '0')
  card.style.cursor = 'pointer'

  const goToDetail = () => {
    window.location.href = `records/detail.html?id=${r.record_id}`
  }
  card.addEventListener('click', goToDetail)
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') goToDetail()
  })

  const top = document.createElement('div')
  top.style.cssText = 'display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;'

  const titleEl = document.createElement('span')
  titleEl.style.cssText = 'font-size: 16px; font-weight: 600; color: var(--ink);'
  titleEl.textContent = r.title

  const statusEl = document.createElement('span')
  if (isNote) {
    statusEl.className = 'db-status'
    statusEl.textContent = '📝 명령어 · 팁'
  } else {
    statusEl.className = `db-status ${r.is_resolved ? 'db-status-resolved' : 'db-status-open'}`
    statusEl.innerHTML = `${r.is_resolved ? RESOLVED_ICON : OPEN_ICON} ${r.is_resolved ? '해결됨' : '미해결'}`
  }

  top.append(titleEl, statusEl)
  card.append(top)

  if (r.project_name) {
    const projectLabel = document.createElement('button')
    projectLabel.className = 'db-page-subtitle'
    projectLabel.style.cssText = 'background: none; border: none; padding: 0; cursor: pointer; text-align: left; font-family: inherit;'
    projectLabel.textContent = `📁 ${r.project_name}`
    projectLabel.addEventListener('click', (e) => {
      e.stopPropagation()
      projectSelect.value = r.project_id
      load()
    })
    card.append(projectLabel)
  }

  if (r.encounter_count > 0) {
    const badge = document.createElement('span')
    badge.className = 'db-count-badge'
    badge.textContent = `다시 만남 ${r.encounter_count}회`
    card.append(badge)
  }

  if (r.tech_stacks.length > 0) {
    const techRow = document.createElement('div')
    techRow.className = 'db-tag-row'
    for (const t of r.tech_stacks) {
      const btn = document.createElement('button')
      btn.className = 'db-tag db-tag-tech'
      btn.textContent = t
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        techInput.value = t
        load()
      })
      techRow.append(btn)
    }
    card.append(techRow)
  }

  const tagRow = document.createElement('div')
  tagRow.className = 'db-tag-row'
  for (const t of r.tags) {
    const btn = document.createElement('button')
    btn.className = 'db-tag'
    btn.textContent = `#${t}`
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      tagInput.value = t
      load()
    })
    tagRow.append(btn)
  }
  card.append(tagRow)

  return card
}

function renderRecords(records) {
  recordsGrid.innerHTML = ''
  emptyText.hidden = records.length > 0
  for (const r of records) {
    recordsGrid.append(renderCard(r))
  }
}

async function load() {
  const q = qInput.value
  const tech = techInput.value
  const tag = tagInput.value
  const project = projectSelect.value
  const type = typeSelect.value
  const resolved = resolvedSelect.value

  errorText.hidden = true
  try {
    if (getToken()) {
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (tech) params.set('tech', tech)
      if (tag) params.set('tag', tag)
      if (project) params.set('project', project)
      if (type) params.set('type', type)
      if (resolved) params.set('resolved', resolved)
      renderRecords(await request(`/records?${params}`))
    } else {
      renderRecords(listGuestRecords({ q, tech, tag, project, type, resolved }))
    }
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
}

searchForm.addEventListener('submit', (e) => {
  e.preventDefault()
  load()
})
projectSelect.addEventListener('change', () => load())
typeSelect.addEventListener('change', () => load())
resolvedSelect.addEventListener('change', () => load())

load()
