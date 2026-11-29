// 기록 상세 화면: 내용 보기, "또 만났다" 기록, 수정·삭제.
// id 가 "guest-..." 면 게스트 기록(이 브라우저에만 저장)이고, 숫자면 서버(계정)에 있는 기록이다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { isGuestId, getGuestRecord, addGuestEncounter, deleteGuestRecord } from './guestStore.js'
import { renderNavbar } from './navbar.js'
// hljs(코드 하이라이트), marked(마크다운 → HTML), DOMPurify(HTML 정제) 는 npm 으로 설치한 게
// 아니라 detail.html 에서 <script> 태그로 CDN 을 불러온 라이브러리라서, import 대신
// window.hljs / window.marked / window.DOMPurify 로 접근한다 (아래 코드에서 사용).

renderNavbar()

// 주소가 detail.html?id=7 처럼 쿼리스트링으로 id 를 넘겨준다 (페이지 자체는 하나뿐이고,
// 어떤 기록을 보여줄지만 주소로 구분한다)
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

// 지금 화면에 보여주고 있는 기록을 기억해 둔다. "또 만났다"로 다시 그릴 때나
// "내보내기" 버튼을 누를 때 서버에 다시 요청하지 않고 이 값을 그대로 쓴다.
let currentRecord = null

// "다시 만남" 한 건을 "시각 — 메모" 형태의 글자로 만든다 (메모가 없으면 시각만)
function encounterText(e) {
  const time = new Date(e.encountered_at).toLocaleString()
  return e.memo ? `${time} — ${e.memo}` : time
}

// 기록 데이터 하나를 받아서 화면의 모든 부분(제목, 상태 배지, 태그/기술스택, 본문,
// 코드 조각, 참고 링크, 다시 만난 기록)을 채워 넣는다. load()/encounter 처리/수정 후 등
// "기록을 다시 보여줘야 하는" 모든 상황에서 이 함수 하나만 부르면 된다.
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

  // 작성 시각과 마지막 수정 시각. 한 번도 수정하지 않은 기록은 작성 시각만 보여준다.
  const dates = [`작성 ${new Date(record.created_at).toLocaleString()}`]
  if (record.updated_at && record.updated_at !== record.created_at) {
    dates.push(`마지막 수정 ${new Date(record.updated_at).toLocaleString()}`)
  }
  document.getElementById('date-label').textContent = dates.join(' · ')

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

  // 이 기록이 지금 보는 사람의 것인지.
  // - 게스트 기록(id 가 "guest-..."): 이 브라우저에만 있으니 볼 수 있는 사람 = 작성자 본인이라 항상 true.
  // - 서버 기록: 서버(recordService.getRecord)가 로그인한 사용자와 작성자를 비교해서 is_mine 으로 알려준다.
  //   (화면에서 직접 비교하지 않는 이유: 브라우저는 자기 user_id 를 모르고, 토큰만 들고 있기 때문)
  const isMine = guest || !!record.is_mine

  // 공개 범위 배지. 게스트 기록은 공개라는 개념이 없어서 배지를 숨긴다.
  const visibilityBadge = document.getElementById('visibility-badge')
  visibilityBadge.hidden = guest
  visibilityBadge.className = `db-visibility ${record.is_public ? 'db-visibility-public' : ''}`
  visibilityBadge.textContent = record.is_public ? '🌐 전체공개' : '🔒 나만보기'

  // 남의 전체공개 기록을 보고 있다면 누가 쓴 기록인지 보여준다 (내 기록이면 숨김).
  // 닉네임은 다른 사용자가 정한 값이라 textContent 로 넣어서 HTML 로 해석되지 않게 한다.
  const authorLabel = document.getElementById('author-label')
  authorLabel.hidden = isMine
  authorLabel.textContent = isMine ? '' : `✍️ ${record.author_nickname}님의 기록`

  // 수정/삭제/"또 만났다"는 작성자만 할 수 있으므로 남의 기록에서는 버튼을 숨긴다.
  // 버튼을 숨기는 건 화면 편의일 뿐이고, 진짜 보안은 서버가 담당한다 —
  // 누가 버튼을 강제로 띄워서 요청을 보내도 서버가 WHERE user_id = ? 조건으로 404 를 돌려준다.
  // "내보내기"는 화면에 보이는 내용을 파일로 저장할 뿐이라 남의 공개 기록에서도 그대로 둔다.
  document.getElementById('edit-link').hidden = !isMine
  document.getElementById('delete-btn').hidden = !isMine
  document.getElementById('encounter-btn').hidden = !isMine
  document.getElementById('encounter-memo').hidden = !isMine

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
    // 메모는 사용자가 입력한 값이라 textContent 로 넣는다
    li.textContent = encounterText(e)
    list.append(li)
  }

  document.getElementById('edit-link').href = `edit.html?id=${id}`
}

// 기록을 불러와서 render() 에 넘긴다. 게스트/서버 분기와 "서버 기록인데 로그인 안 됨" 케이스를
// 여기서 전부 처리하므로, 이후 코드는 이 함수를 다시 부르기만 하면 최신 상태로 갱신된다.
async function load() {
  if (guest) {
    try {
      render(getGuestRecord(id))
    } catch (err) {
      showError(err.message)
    }
    return
  }
  // 서버 기록은 로그인 여부와 상관없이 요청한다. (예전에는 로그인 안 했으면 바로 로그인 화면으로 보냈지만,
  // 이제 게스트도 전체공개 기록은 볼 수 있어야 하므로 그 강제 이동을 없앴다)
  //   - 전체공개 기록 또는 내 기록 → 서버가 내용을 돌려줘서 그대로 보여준다
  //   - 남의 비공개 기록 / 없는 기록 → 서버가 404 를 돌려주고, request() 가 에러를 던져서 catch 로 온다
  try {
    render(await request(`/records/${id}`))
  } catch (err) {
    // 게스트라면 "내 비공개 기록인데 로그인을 안 해서 못 보는" 경우일 수도 있으니 안내를 덧붙인다
    showError(getToken() ? err.message : `${err.message} 비공개 기록이라면 로그인 후 확인해 주세요.`)
  }
}

document.getElementById('encounter-btn').addEventListener('click', async () => {
  const memoInput = document.getElementById('encounter-memo')
  const memo = memoInput.value.trim()
  if (guest) {
    try {
      render(addGuestEncounter(id, memo))
      memoInput.value = ''
    } catch (err) {
      showError(err.message)
    }
    return
  }
  try {
    await request(`/records/${id}/encounters`, { method: 'POST', body: { memo } })
    memoInput.value = ''
    await load() // 횟수를 다시 불러와 화면을 갱신한다
  } catch (err) {
    showError(err.message)
  }
})

// 기록 하나를 마크다운 문서 텍스트로 조립한다. 줄 배열(lines)에 순서대로 push 한 뒤
// 마지막에 '\n' 으로 합치는 방식 — 조건에 따라 섹션을 넣고 빼기가 문자열 이어붙이기보다 깔끔하다.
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
    for (const e of record.encounters) lines.push(`- ${encounterText(e)}`)
    lines.push('')
  }

  return lines.join('\n')
}

// "내보내기" 버튼: 서버에 아무것도 요청하지 않고, 브라우저 안에서 바로 .md 파일을 만들어 받는다.
// Blob 으로 텍스트를 파일처럼 감싸고, URL.createObjectURL 로 그 파일을 가리키는 임시 주소를 만든 뒤,
// 화면에 보이지 않는 <a download> 를 하나 만들어 클릭한 것처럼 흉내 내면 다운로드가 시작된다.
// 다 쓰고 나면 revokeObjectURL 로 임시 주소를 해제해서 메모리에 계속 남지 않게 한다.
document.getElementById('export-btn').addEventListener('click', () => {
  if (!currentRecord) return
  const blob = new Blob([buildMarkdown(currentRecord)], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  // 파일 이름에 못 쓰는 문자(\ / : * ? " < > |)는 밑줄로 바꿔서 저장 에러를 막는다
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
