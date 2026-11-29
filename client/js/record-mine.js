// 내 기록 화면(mine.html): 로그인한 사용자 본인이 작성한 기록만(공개/비공개 모두) 모아 보여준다.
// 서버의 GET /records/mine 은 WHERE r.user_id = (내 id) 로만 거르기 때문에,
// 다른 사용자의 기록은 전체공개든 비공개든 절대 섞이지 않는다 (recordService.listRecords 참고).
// 홈(home.js)과 화면 구성은 거의 같고, 차이점은
//   1) 로그인 필수 (게스트 기록은 홈에서 본다)
//   2) "공개 범위" 필터가 하나 더 있다
//   3) 맨 위에 개수 요약(해결/미해결, 전체공개/나만보기)을 보여준다
import { request } from './api.js'
import { getToken, logout } from './auth.js'
import { listProjects } from './projects.js'
import { renderNavbar } from './navbar.js'
import { renderRecordCard } from './recordCard.js'

// 로그인 안 했으면 볼 게 없으므로 로그인 화면으로 보낸다.
// location.href 를 바꿔도 이 파일의 나머지 코드는 페이지가 넘어가기 전까지 계속 실행되기 때문에,
// 맨 아래에서 getToken() 을 한 번 더 확인해서 쓸데없는 401 요청을 보내지 않게 했다.
if (!getToken()) {
  window.location.href = 'login.html'
}

renderNavbar()

// 화면의 입력칸/필터/출력 영역들을 미리 찾아 둔다 (매번 getElementById 를 부르지 않으려고)
const searchForm = document.getElementById('search-form')
const qInput = document.getElementById('q-input') // 키워드 검색 (제목/에러 메시지/원인/해결 방법/프로젝트/태그/기술 스택)
const techInput = document.getElementById('tech-input') // 기술 스택 이름 정확히 일치
const tagInput = document.getElementById('tag-input') // 태그 이름 정확히 일치
const projectSelect = document.getElementById('project-select') // 프로젝트별 확인
const typeSelect = document.getElementById('type-select') // 에러 / 명령어·팁
const resolvedSelect = document.getElementById('resolved-select') // 해결 여부
const visibilitySelect = document.getElementById('visibility-select') // 공개 범위 (이 화면에만 있는 필터)
const summaryText = document.getElementById('summary-text')
const errorText = document.getElementById('error-text')
const recordsGrid = document.getElementById('records-grid')
const emptyText = document.getElementById('empty-text')

// 내 프로젝트 목록을 "전체 프로젝트" / "미분류" 옵션 뒤에 채워 넣는다
// (선택한 프로젝트의 생성일을 보여주려고 목록을 myProjects 에 기억해 둔다)
let myProjects = []
const projectInfo = document.getElementById('project-info')

function renderProjectInfo() {
  const project = myProjects.find((p) => String(p.project_id) === projectSelect.value)
  projectInfo.hidden = !project
  if (project) {
    document.getElementById('project-info-text').textContent =
      `📁 ${project.name} · ${new Date(project.created_at).toLocaleDateString()} 생성`
  }
}

listProjects().then((projects) => {
  myProjects = projects
  for (const p of projects) {
    const option = document.createElement('option')
    option.value = p.project_id
    option.textContent = p.name
    projectSelect.append(option)
  }
})

// 카드의 칩(프로젝트/기술 스택/태그)을 눌렀을 때 이 화면의 필터 칸을 채우고 다시 불러오게 한다.
// 상세 페이지는 records/ 폴더 안에 있으므로 주소 앞에 records/ 를 붙인다 (mine.html 은 루트에 있음).
const cardOptions = {
  detailHref: (r) => `records/detail.html?id=${r.record_id}`,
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

// 받아온 기록 배열을 카드로 그리고, 맨 위 요약 문구도 같이 계산한다.
// 요약은 서버에 따로 묻지 않고 지금 화면에 받은 목록으로 바로 센다 — 그래서 필터를 걸면 요약도 그 결과 기준으로 바뀐다.
function renderRecords(records) {
  recordsGrid.innerHTML = '' // 이전 결과를 지우고 처음부터 다시 그린다
  emptyText.hidden = records.length > 0
  for (const r of records) {
    recordsGrid.append(renderRecordCard(r, cardOptions))
  }
  // "해결됨/미해결"은 에러 기록에만 있는 개념이라, 명령어·팁 노트는 빼고 센다
  const errors = records.filter((r) => r.record_type !== 'note')
  const resolved = errors.filter((r) => r.is_resolved).length
  const publicCount = records.filter((r) => r.is_public).length
  summaryText.textContent =
    `${records.length}개 · 해결됨 ${resolved} / 미해결 ${errors.length - resolved} · ` +
    `🌐 전체공개 ${publicCount} / 🔒 나만보기 ${records.length - publicCount}`
}

// 필터 칸들의 현재 값을 모아서 GET /records/mine?... 으로 요청하고 결과를 그린다
async function load() {
  const params = new URLSearchParams()
  const filters = {
    q: qInput.value.trim(),
    tech: techInput.value.trim(),
    tag: tagInput.value.trim(),
    project: projectSelect.value,
    type: typeSelect.value,
    resolved: resolvedSelect.value,
    visibility: visibilitySelect.value, // 'public' | 'private' | '' (전체)
  }
  // 값이 비어 있는 필터는 쿼리스트링에 아예 넣지 않는다 (서버는 없는 필터를 "조건 없음"으로 처리한다).
  // Object.entries 는 { q: 'abc', tag: '' } 를 [['q','abc'], ['tag','']] 같은 [키, 값] 쌍 배열로 바꿔 준다.
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }

  renderProjectInfo()
  errorText.hidden = true
  try {
    renderRecords(await request(`/records/mine?${params}`))
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
}

// 검색 버튼(또는 입력칸에서 Enter)을 누르면 페이지 새로고침 대신 load() 로 다시 불러온다
searchForm.addEventListener('submit', (e) => {
  e.preventDefault()
  load()
})
// 드롭다운 필터들은 값을 고르는 즉시 바로 다시 불러온다 (검색 버튼을 따로 안 눌러도 되게)
for (const select of [projectSelect, typeSelect, resolvedSelect, visibilitySelect]) {
  select.addEventListener('change', () => load())
}

// 프로젝트 삭제: 기록은 남고 미분류가 된다. 삭제 후에는 전체 목록을 다시 보여준다.
document.getElementById('project-delete-btn').addEventListener('click', async () => {
  const id = projectSelect.value
  if (!confirm('프로젝트를 삭제할까요? 소속 기록은 지워지지 않고 미분류가 됩니다.')) return
  try {
    await request(`/projects/${id}`, { method: 'DELETE' })
    myProjects = myProjects.filter((p) => String(p.project_id) !== id)
    projectSelect.querySelector(`option[value="${id}"]`).remove()
    projectSelect.value = ''
    await load()
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})

// 회원 탈퇴: 서버가 비밀번호를 다시 확인하고, 성공하면 로그아웃한다
document.getElementById('withdraw-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!confirm('정말 탈퇴할까요? 내 기록과 프로젝트가 모두 삭제되고 되돌릴 수 없습니다.')) return
  const withdrawError = document.getElementById('withdraw-error')
  withdrawError.hidden = true
  try {
    const password = document.getElementById('withdraw-password').value
    await request('/auth/me', { method: 'DELETE', body: { password } })
    logout()
    window.location.href = 'login.html'
  } catch (err) {
    withdrawError.textContent = err.message
    withdrawError.hidden = false
  }
})

// 계정 정보(이메일, 가입일)를 보여준다
if (getToken()) {
  request('/auth/me')
    .then((me) => {
      document.getElementById('account-info').textContent =
        `${me.nickname} (${me.email}) · ${new Date(me.created_at).toLocaleDateString()} 가입`
    })
    .catch(() => {}) // 계정 정보를 못 불러와도 기록 목록은 그대로 쓸 수 있다
}

// 로그인한 경우에만 첫 목록을 불러온다 (게스트는 위에서 로그인 화면으로 넘어가는 중)
if (getToken()) load()
