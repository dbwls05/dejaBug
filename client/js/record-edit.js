// 기록 수정 화면. new.html(record-new.js)과 거의 같은 폼이지만,
// 기존 값을 불러와 채워 넣고, 저장할 때 POST 대신 PUT 을 쓴다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { isGuestId, getGuestRecord, updateGuestRecord, findSimilarGuestRecords } from './guestStore.js'
import { listProjects, createProject } from './projects.js'
import { renderNavbar } from './navbar.js'
// 새 기록 화면과 같은 "해결 여부" 토글 / "공개 범위" 선택 로직 (recordForm.js 참고).
// 수정 화면은 기존 값을 채워 넣어야 해서 setResolved / setPublic 을 추가로 가져온다.
import { setFormRecordType, setResolved, isResolvedChecked, solutionValue, setPublic, isPublicSelected } from './recordForm.js'

renderNavbar()

const id = new URLSearchParams(window.location.search).get('id')
const guest = isGuestId(id)

const loadingText = document.getElementById('loading-text')
const loadErrorText = document.getElementById('load-error-text')
const formWrapper = document.getElementById('form-wrapper')

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
}

const form = document.getElementById('record-form')
const errorText = document.getElementById('error-text')
const projectSelect = document.getElementById('project-select')
const newProjectName = document.getElementById('new-project-name')

// 에러 기록 / 명령어·팁 전환 (record-new.js 의 setRecordType 과 동일한 로직 — 거기 주석 참고)
let recordType = 'error'
const typeErrorBtn = document.getElementById('type-error')
const typeNoteBtn = document.getElementById('type-note')
const errorOnlyFields = document.getElementById('error-only-fields')
const isResolvedRow = document.getElementById('is-resolved-row')
const solutionLabel = document.getElementById('solution-label')
const solutionInput = document.getElementById('solution')
const pageSubtitle = document.getElementById('page-subtitle')

function setRecordType(type) {
  recordType = type
  const isNote = type === 'note'
  typeErrorBtn.classList.toggle('active', !isNote)
  typeNoteBtn.classList.toggle('active', isNote)
  errorOnlyFields.hidden = isNote
  isResolvedRow.hidden = isNote
  setFormRecordType(type) // 해결 방법 칸 잠금 여부를 유형에 맞게 다시 계산한다
  if (isNote) {
    solutionLabel.textContent = '내용'
    solutionInput.placeholder = '명령어, 설정 방법, 팁 등을 자유롭게 적어 두세요'
    pageSubtitle.textContent = '자주 쓰는 명령어나 팁을 적어 두면 다음에 또 찾아보기 좋아요.'
    similarPanel.hidden = true
  } else {
    solutionLabel.textContent = '해결 방법'
    solutionInput.placeholder = '어떻게 해결했는지'
    pageSubtitle.textContent = '에러 메시지, 원인, 해결 방법을 남겨 두면 다음에 또 만나도 바로 찾을 수 있어요.'
  }
}

typeErrorBtn.addEventListener('click', () => setRecordType('error'))
typeNoteBtn.addEventListener('click', () => setRecordType('note'))

projectSelect.addEventListener('change', () => {
  newProjectName.hidden = projectSelect.value !== '__new__'
  if (!newProjectName.hidden) newProjectName.focus()
})

// 제목/에러 메시지를 입력하는 동안 비슷한 과거 기록을 찾아 보여준다 (수정 중인 기록 자신은 제외)
const titleInput = document.getElementById('title')
const errorMessageInput = document.getElementById('error_message')
const similarPanel = document.getElementById('similar-panel')
const similarList = document.getElementById('similar-list')

// 디바운스: 글자를 칠 때마다 요청하지 않고, 입력이 잠깐 멈췄을 때만 fn 을 실행한다
function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

async function updateSimilar() {
  if (recordType === 'note') {
    similarPanel.hidden = true
    return
  }
  const text = `${titleInput.value} ${errorMessageInput.value}`.trim()
  // exclude=id 를 꼭 같이 보내야 한다 — 안 그러면 "지금 수정 중인 이 기록 자신"이
  // 자기 자신과 가장 비슷한 기록으로 추천 목록에 떠버린다
  const matches = text
    ? guest
      ? findSimilarGuestRecords(text, id)
      : await request(`/records/similar?q=${encodeURIComponent(text)}&exclude=${id}`)
    : []

  similarList.innerHTML = ''
  similarPanel.hidden = matches.length === 0
  for (const m of matches) {
    const li = document.createElement('li')
    const link = document.createElement('a')
    link.href = `detail.html?id=${m.record_id}`
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = `${m.is_resolved ? '✅' : '🔧'} ${m.title}`
    li.append(link)
    similarList.append(li)
  }
}

const debouncedUpdateSimilar = debounce(updateSimilar, 400)
titleInput.addEventListener('input', debouncedUpdateSimilar)
errorMessageInput.addEventListener('input', debouncedUpdateSimilar)

// 프로젝트 목록 불러오기와 기존 기록 불러오기를 같이 진행한 뒤, 둘 다 끝나면 화면을 채운다.
// currentProjectId 에 일단 값만 저장해 두고, <select> 에 실제로 넣는 건 맨 아래
// Promise.all 이 둘 다 끝난 뒤에 한다 — 그래야 "이 기록의 프로젝트"가 아직 옵션 목록에
// 추가되기 전에 선택을 시도해서 실패하는 순서 문제가 생기지 않는다.
let currentProjectId = ''

// new.html 과 달리 "+ 새 프로젝트 만들기" 옵션 앞에 끼워 넣는 게 아니라 그냥 끝에 추가해도 되는데,
// HTML 쪽에 이미 new.html 과 같은 구조(마지막이 __new__ 옵션)로 맞춰 둬서 동일하게 처리한다
async function populateProjects() {
  const projects = await listProjects()
  const newOption = projectSelect.querySelector('option[value="__new__"]')
  for (const p of projects) {
    const option = document.createElement('option')
    option.value = p.project_id
    option.textContent = p.name
    projectSelect.insertBefore(option, newOption)
  }
}

// 수정할 기록의 기존 값을 서버/게스트 저장소에서 가져와 모든 입력칸에 채워 넣는다
async function loadRecord() {
  // 서버에 있는 기록인데 로그인이 안 돼 있으면 볼 수 없다
  if (!guest && !getToken()) {
    window.location.href = '../login.html'
    return
  }
  const record = guest ? getGuestRecord(id) : await request(`/records/${id}`)
  // GET /records/:id 는 남의 전체공개 기록도 돌려주기 때문에, 주소창에 edit.html?id=남의기록 을 직접 입력하면
  // 남의 기록이 수정 폼에 채워질 수 있다. 그래서 is_mine 이 false 면 폼을 열지 않고 에러를 던진다
  // (아래 Promise.all 의 catch 가 받아서 에러 문구를 보여준다). 서버도 PUT 에서 user_id 로 한 번 더 막는다.
  if (!guest && !record.is_mine) throw new Error('본인이 작성한 기록만 수정할 수 있습니다.')

  currentProjectId = record.project_id || ''
  setRecordType(record.record_type || 'error')
  titleInput.value = record.title
  errorMessageInput.value = record.error_message || ''
  document.getElementById('cause').value = record.cause || ''
  solutionInput.value = record.solution || ''
  document.getElementById('code_snippet').value = record.code_snippet || ''
  document.getElementById('reference_link').value = record.reference_link || ''
  // 태그/기술 스택은 배열로 들어있던 걸 다시 "a, b, c" 쉼표 문자열로 합쳐서 입력칸에 보여준다
  // (작성 폼과 반대 방향 변환 — record-new.js 의 submit 핸들러에서 쉼표 문자열 → 배열로 바꾸는 것과 짝을 이룬다)
  document.getElementById('tech_stacks').value = (record.tech_stacks || []).join(', ')
  document.getElementById('tags').value = (record.tags || []).join(', ')
  // DB 에 저장된 해결 여부/공개 범위로 토글과 버튼을 맞춘다.
  // 토글이 OFF 로 채워지면 해결 방법 칸도 같이 숨겨진다 (게스트 기록은 is_public 이 없어서 나만보기가 된다)
  setResolved(record.is_resolved)
  setPublic(record.is_public)
}

// 두 비동기 작업(프로젝트 목록, 기록 데이터)을 동시에 시작하고 "둘 다" 끝나길 기다린다.
// 순서대로 await 하는 것보다 빠르고(동시에 네트워크 요청이 나간다), 하나라도 실패하면
// catch 로 떨어져서 로딩 화면 대신 에러 메시지를 보여준다.
Promise.all([populateProjects(), loadRecord()])
  .then(() => {
    projectSelect.value = currentProjectId
    loadingText.hidden = true
    formWrapper.hidden = false
  })
  .catch((err) => {
    loadingText.hidden = true
    loadErrorText.hidden = false
    loadErrorText.textContent = err.message
  })

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  errorText.hidden = true

  const body = {
    record_type: recordType,
    title: document.getElementById('title').value,
    error_message: document.getElementById('error_message').value,
    cause: document.getElementById('cause').value,
    solution: solutionValue(), // 토글을 OFF 로 바꿔서 저장하면 기존 해결 방법도 비워진다
    code_snippet: document.getElementById('code_snippet').value,
    reference_link: document.getElementById('reference_link').value,
    is_resolved: isResolvedChecked(),
    is_public: isPublicSelected(), // 여기서 공개 범위를 바꾸면 저장 즉시 다른 사용자에게 보이거나 숨겨진다
    tags: document
      .getElementById('tags')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    tech_stacks: document
      .getElementById('tech_stacks')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  }

  try {
    if (projectSelect.value === '__new__') {
      const project = await createProject(newProjectName.value)
      body.project_id = project.project_id
    } else {
      body.project_id = projectSelect.value || null
    }

    if (guest) {
      updateGuestRecord(id, body)
    } else {
      await request(`/records/${id}`, { method: 'PUT', body })
    }
    window.location.href = `detail.html?id=${id}`
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})
