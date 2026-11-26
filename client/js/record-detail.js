// 기록 상세 화면: 내용 보기, "또 만났다" 기록, 수정·삭제.
// id 가 "guest-..." 면 게스트 기록(이 브라우저에만 저장)이고, 숫자면 서버(계정)에 있는 기록이다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { isGuestId, getGuestRecord, addGuestEncounter, deleteGuestRecord } from './guestStore.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

const id = new URLSearchParams(window.location.search).get('id')
const guest = isGuestId(id)

const loadingText = document.getElementById('loading-text')
const errorText = document.getElementById('error-text')
const detailContent = document.getElementById('detail-content')

const RESOLVED_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6 9 17l-5-5" stroke="var(--success)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'
const OPEN_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" stroke="var(--warning)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'

function showError(message) {
  loadingText.hidden = true
  detailContent.hidden = true
  errorText.hidden = false
  errorText.textContent = message
}

// 마크다운 텍스트를 HTML로 바꿔서 넣는다. marked 로 변환한 뒤 DOMPurify 로 정제해서
// 사용자가 입력한 텍스트에 악성 스크립트가 섞여 있어도 안전하게 보여준다.
function renderMarkdown(el, text) {
  if (!text) {
    el.textContent = ''
    return
  }
  el.innerHTML = window.DOMPurify.sanitize(window.marked.parse(text))
}

let currentRecord = null

function render(record) {
  currentRecord = record
  loadingText.hidden = true
  errorText.hidden = true
  detailContent.hidden = false

  document.getElementById('record-title').textContent = record.title

  const isNote = record.record_type === 'note'
  const statusEl = document.getElementById('record-status')
  if (isNote) {
    statusEl.className = 'db-status'
    statusEl.textContent = '📝 명령어 · 팁'
  } else {
    statusEl.className = `db-status ${record.is_resolved ? 'db-status-resolved' : 'db-status-open'}`
    statusEl.innerHTML = `${record.is_resolved ? RESOLVED_ICON : OPEN_ICON} ${record.is_resolved ? '해결됨' : '미해결'}`
  }

  document.getElementById('error-only-section').hidden = isNote
  document.getElementById('encounter-section').hidden = isNote
  document.getElementById('solution-heading').textContent = isNote ? '내용' : '해결 방법'

  const projectLabel = document.getElementById('project-label')
  projectLabel.hidden = !record.project_name
  projectLabel.textContent = record.project_name ? `📁 ${record.project_name}` : ''

  const techStackRow = document.getElementById('tech-stack-row')
  techStackRow.innerHTML = ''
  for (const t of record.tech_stacks) {
    const span = document.createElement('span')
    span.className = 'db-tag db-tag-tech'
    span.style.cursor = 'default'
    span.textContent = t
    techStackRow.append(span)
  }

  const tagRow = document.getElementById('tag-row')
  tagRow.innerHTML = ''
  if (record.tags.length === 0) {
    const span = document.createElement('span')
    span.className = 'db-page-subtitle'
    span.textContent = '태그 없음'
    tagRow.append(span)
  } else {
    for (const t of record.tags) {
      const span = document.createElement('span')
      span.className = 'db-tag'
      span.style.cursor = 'default'
      span.textContent = `#${t}`
      tagRow.append(span)
    }
  }

  document.getElementById('guest-notice').hidden = !guest

  document.getElementById('error-message-text').textContent = record.error_message
  renderMarkdown(document.getElementById('cause-text'), record.cause)
  renderMarkdown(document.getElementById('solution-text'), record.solution)

  document.getElementById('code-section').hidden = !record.code_snippet
  const codeEl = document.getElementById('code-snippet-text')
  codeEl.textContent = record.code_snippet || ''
  codeEl.removeAttribute('data-highlighted') // 다시 렌더링할 때 hljs 가 "이미 했음"으로 건너뛰지 않도록
  if (record.code_snippet && window.hljs) {
    window.hljs.highlightElement(codeEl)
  }

  document.getElementById('reference-section').hidden = !record.reference_link
  const referenceLink = document.getElementById('reference-link-text')
  referenceLink.href = record.reference_link || '#'
  referenceLink.textContent = `🔗 ${record.reference_link || ''}`

  document.getElementById('encounter-heading').textContent = `다시 만난 횟수: ${record.encounters.length}회`

  const list = document.getElementById('encounter-list')
  list.innerHTML = ''
  for (const e of record.encounters) {
    const li = document.createElement('li')
    li.style.fontSize = '14px'
    li.style.color = 'var(--muted)'
    li.textContent = new Date(e.encountered_at).toLocaleString()
    list.append(li)
  }

  document.getElementById('edit-link').href = `edit.html?id=${id}`
}

async function load() {
  if (guest) {
    try {
      render(getGuestRecord(id))
    } catch (err) {
      showError(err.message)
    }
    return
  }
  // 서버에 있는 기록인데 로그인이 안 돼 있으면 볼 수 없다
  if (!getToken()) {
    window.location.href = '../login.html'
    return
  }
  try {
    render(await request(`/records/${id}`))
  } catch (err) {
    showError(err.message)
  }
}

document.getElementById('encounter-btn').addEventListener('click', async () => {
  if (guest) {
    try {
      render(addGuestEncounter(id))
    } catch (err) {
      showError(err.message)
    }
    return
  }
  try {
    await request(`/records/${id}/encounters`, { method: 'POST', body: {} })
    await load() // 횟수를 다시 불러와 화면을 갱신한다
  } catch (err) {
    showError(err.message)
  }
})

// 기록 하나를 마크다운 파일로 만들어 내려받는다
function buildMarkdown(record) {
  const isNote = record.record_type === 'note'
  const lines = [`# ${record.title}`, '']

  lines.push(isNote ? '_명령어 · 팁_' : `상태: ${record.is_resolved ? '해결됨' : '미해결'}`)
  if (record.project_name) lines.push(`프로젝트: ${record.project_name}`)
  if (record.tech_stacks.length > 0) lines.push(`기술 스택: ${record.tech_stacks.join(', ')}`)
  if (record.tags.length > 0) lines.push(`태그: ${record.tags.map((t) => `#${t}`).join(' ')}`)
  lines.push('')

  if (!isNote) {
    if (record.error_message) lines.push('## 에러 메시지', '```', record.error_message, '```', '')
    if (record.cause) lines.push('## 원인', record.cause, '')
  }

  lines.push(`## ${isNote ? '내용' : '해결 방법'}`, record.solution || '', '')

  if (record.code_snippet) lines.push('## 코드 조각', '```', record.code_snippet, '```', '')
  if (record.reference_link) lines.push('## 참고 링크', record.reference_link, '')

  if (!isNote && record.encounters.length > 0) {
    lines.push(`## 다시 만난 기록 (${record.encounters.length}회)`)
    for (const e of record.encounters) lines.push(`- ${new Date(e.encountered_at).toLocaleString()}`)
    lines.push('')
  }

  return lines.join('\n')
}

document.getElementById('export-btn').addEventListener('click', () => {
  if (!currentRecord) return
  const blob = new Blob([buildMarkdown(currentRecord)], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${currentRecord.title.replace(/[\\/:*?"<>|]/g, '_') || 'record'}.md`
  a.click()
  URL.revokeObjectURL(url)
})

document.getElementById('delete-btn').addEventListener('click', async () => {
  if (!confirm('정말 삭제할까요?')) return
  if (guest) {
    deleteGuestRecord(id)
    window.location.href = '../index.html'
    return
  }
  try {
    await request(`/records/${id}`, { method: 'DELETE' })
    window.location.href = '../index.html'
  } catch (err) {
    showError(err.message)
  }
})

load()
