// 홈 화면: 내 기록 + 다른 사용자들이 전체공개한 기록을 한 번에 보여주고 검색한다.
// 로그인했으면 서버가 "내 기록(공개/비공개) + 남의 전체공개 기록"을 돌려주고,
// 게스트면 서버의 전체공개 기록 + 이 브라우저에 저장된 게스트 기록을 합쳐서 보여준다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { listGuestRecords } from './guestStore.js'
import { listProjects } from './projects.js'
import { renderNavbar } from './navbar.js'
import { renderRecordCard } from './recordCard.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
  guestNotice.innerHTML =
    '게스트 모드예요. 다른 사용자들이 전체공개한 기록과, 이 브라우저에만 저장된 내 기록이 보여요. <a href="login.html">로그인</a>하면 계정으로 옮겨서 다른 기기에서도 볼 수 있어요.'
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

// 카드 그리기 옵션 (recordCard.js 참고). 카드의 칩을 누르면 이 화면의 검색/필터 칸을 채우고 다시 불러온다.
// 홈에는 내 기록과 남의 기록이 섞여 있으므로 showMineBadge 를 켜서 내 기록에 "내 기록" 표시를 붙인다.
const cardOptions = {
  detailHref: (r) => `records/detail.html?id=${r.record_id}`,
  showMineBadge: true,
  onProject: (r) => {
    projectSelect.value = r.project_id
    load()
  },
  onTech: (name) => {
    techInput.value = name
    load()
  },
  onTag: (name) => {
    tagInput.value = name
    load()
  },
}

// 받아온 기록 배열 전체를 카드로 바꿔서 그리드에 다시 채운다 (검색/필터가 바뀔 때마다 통째로 다시 그림)
function renderRecords(records) {
  recordsGrid.innerHTML = ''
  emptyText.hidden = records.length > 0
  for (const r of records) {
    recordsGrid.append(renderRecordCard(r, cardOptions))
  }
}

// 검색창/필터 값들을 읽어서 목록을 다시 불러온다.
// 같은 filters 객체를 서버 요청(쿼리스트링)과 게스트 로컬 검색(listGuestRecords) 양쪽에 그대로 쓴다.
async function load() {
  // trim() 으로 앞뒤 공백을 지워서, 실수로 스페이스만 들어간 값이 검색 조건이 되지 않게 한다
  const filters = {
    q: qInput.value.trim(),
    tech: techInput.value.trim(),
    tag: tagInput.value.trim(),
    project: projectSelect.value,
    type: typeSelect.value,
    resolved: resolvedSelect.value,
  }
  // 값이 있는 필터만 쿼리스트링에 넣는다 (예: { q: 'cors', tag: '' } → "q=cors").
  // URLSearchParams 가 한글/특수문자를 알아서 인코딩해 준다.
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }

  errorText.hidden = true
  try {
    if (getToken()) {
      // 로그인: 서버가 "내 기록(공개/비공개) + 남의 전체공개 기록"을 한 번에 검색해서 최신순으로 돌려준다.
      // 남의 비공개 기록을 걸러내는 일은 서버(SQL)가 하므로, 화면에서 따로 거를 필요가 없다.
      renderRecords(await request(`/records?${params}`))
      return
    }
    // 게스트: 두 군데에서 가져와 합친다.
    //   1) 이 브라우저에 저장된 게스트 기록 — 다른 사람에게 공유할 수 없으니 항상 "내 기록 · 나만보기"로 표시한다
    //   2) 서버의 전체공개 기록 — 토큰 없이 요청하면 서버(optionalAuth)가 게스트로 보고 전체공개 기록만 준다
    const guestRecords = listGuestRecords(filters).map((r) => ({ ...r, is_mine: true, is_public: false }))
    let publicRecords = []
    try {
      publicRecords = await request(`/records?${params}`)
    } catch (err) {
      // 서버가 꺼져 있어도 이 브라우저의 기록은 보여줄 수 있으므로, 에러 문구만 띄우고 계속 진행한다
      errorText.textContent = `전체공개 기록을 불러오지 못했어요: ${err.message}`
      errorText.hidden = false
    }
    // 두 목록을 이어 붙인 뒤 작성 시각 기준 최신순으로 다시 정렬한다.
    // sort 의 비교 함수가 양수를 돌려주면 b 가 a 보다 앞에 온다 → b 가 더 최근이면 앞으로 = 내림차순.
    renderRecords([...guestRecords, ...publicRecords].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)))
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
