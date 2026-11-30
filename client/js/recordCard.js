// 기록 목록 카드. 홈(home.js)과 내 기록(record-mine.js) 화면이 같이 쓴다.
// innerHTML 로 한 번에 넣지 않고 createElement 로 하나씩 조립하는 이유: 태그/기술스택 버튼마다
// 클릭 이벤트(필터 적용)를 달아야 해서, DOM 엘리먼트를 직접 들고 있어야 addEventListener 가 가능하다.

// 해결됨(체크 모양)/미해결(X 모양) 상태 아이콘. 매 카드마다 새로 만들지 않고 문자열 하나로 재사용한다.
const RESOLVED_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 6 9 17l-5-5" stroke="var(--success)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'
const OPEN_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" stroke="var(--warning)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>'

// 기록 하나(r)를 받아서 목록에 들어갈 카드 DOM 을 통째로 만들어 돌려준다.
// 예전에는 home.js 안에 있던 함수인데, 내 기록 페이지에서도 똑같은 카드가 필요해져서 이 파일로 옮겼다.
// 두 화면은 "칩을 눌렀을 때 어느 검색창을 채울지"만 다르므로, 그 부분은 콜백(options)으로 받는다.
//
// r: 서버(또는 게스트 저장소)가 돌려준 기록 요약 객체
//    (title, record_type, is_resolved, is_public, is_mine, author_nickname, project_name, tags, tech_stacks ...)
// options:
//   detailHref(r)  카드를 눌렀을 때 이동할 상세 페이지 주소를 만드는 함수
//   showMineBadge  "내 기록" 글자를 붙일지 여부 (홈처럼 남의 기록과 섞여 있을 때만 켠다 — 내 기록 페이지는 전부 내 거라 필요 없음)
//   onProject(r) / onTech(name) / onTag(name)  프로젝트/기술 스택/태그 칩을 눌렀을 때 필터를 거는 콜백
export function renderRecordCard(r, { detailHref, showMineBadge = false, onProject, onTech, onTag }) {
  const isNote = r.record_type === 'note'
  const card = document.createElement('div')
  card.className = `db-card ${isNote ? 'db-card-note' : r.is_resolved ? 'db-card-resolved' : 'db-card-open'}`
  card.setAttribute('role', 'link')
  card.setAttribute('tabindex', '0')
  card.style.cursor = 'pointer'

  // 카드 전체가 클릭 가능한 "링크"처럼 동작하게 한다. role="link"/tabindex 를 줬으니
  // 마우스 클릭뿐 아니라 Tab 으로 포커스한 뒤 Enter 키로도 들어갈 수 있어야 한다.
  const goToDetail = () => {
    window.location.href = detailHref(r)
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

  // 공개 범위 + 작성자 줄.
  // - 모든 카드: 🌐 전체공개 / 🔒 나만보기 배지 (내 기록 페이지에서 "공개/비공개 상태 확인" 용도)
  // - 내 기록: (홈에서만) "내 기록" 글자를 붙여서 남의 기록과 구분한다
  // - 남의 기록: 서버가 전체공개 기록만 보내주므로 항상 🌐 이고, 누가 썼는지 닉네임을 보여준다
  // 닉네임은 다른 사용자가 입력한 값이라 innerHTML 이 아니라 textContent 로 넣어서 HTML 로 해석되지 않게 한다.
  const meta = document.createElement('div')
  meta.className = 'db-meta-row'
  const visibility = document.createElement('span')
  visibility.className = `db-visibility ${r.is_public ? 'db-visibility-public' : ''}`
  visibility.textContent = r.is_public ? '🌐 전체공개' : '🔒 나만보기'
  meta.append(visibility)
  if (r.is_mine) {
    if (showMineBadge) {
      const mine = document.createElement('span')
      mine.className = 'db-mine-badge'
      mine.textContent = '내 기록'
      meta.append(mine)
    }
  } else if (r.author_nickname) {
    const author = document.createElement('span')
    author.textContent = `✍️ ${r.author_nickname}`
    meta.append(author)
  }
  card.append(meta)

  if (r.project_name) {
    // 프로젝트 이름을 버튼으로 만들어서, 클릭하면 그 프로젝트로 바로 필터링되게 한다
    // (e.stopPropagation 을 꼭 해야 한다 — 안 그러면 카드 자체의 클릭 이벤트까지 같이 발동해서
    // 필터링 대신 상세 페이지로 이동해버린다)
    // 남의 프로젝트는 내 프로젝트 필터 목록에 없으므로 내 기록일 때만 버튼으로 만든다.
    const clickable = r.is_mine && onProject
    const projectLabel = document.createElement(clickable ? 'button' : 'span')
    projectLabel.className = 'db-page-subtitle'
    projectLabel.style.cssText = 'background: none; border: none; padding: 0; text-align: left; font-family: inherit;'
    projectLabel.textContent = `📁 ${r.project_name}`
    if (clickable) {
      projectLabel.style.cursor = 'pointer'
      projectLabel.addEventListener('click', (e) => {
        e.stopPropagation()
        onProject(r)
      })
    }
    card.append(projectLabel)
  }

  if (r.encounter_count > 0) {
    const badge = document.createElement('span')
    badge.className = 'db-count-badge'
    badge.textContent = `다시 만남 ${r.encounter_count}회`
    card.append(badge)
  }

  // 기술 스택 칩들: 클릭하면 "기술 스택" 검색창에 그 이름을 채우고 다시 불러온다 (태그도 동일한 방식)
  if (r.tech_stacks.length > 0) {
    const techRow = document.createElement('div')
    techRow.className = 'db-tag-row'
    for (const t of r.tech_stacks) {
      const btn = document.createElement('button')
      btn.className = 'db-tag db-tag-tech'
      btn.textContent = t
      btn.addEventListener('click', (e) => {
        e.stopPropagation()
        onTech(t)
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
      onTag(t)
    })
    tagRow.append(btn)
  }
  card.append(tagRow)

  return card
}
