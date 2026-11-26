// 새 기록 작성 화면.
// 로그인 안 한 게스트는 이 브라우저(localStorage)에 기록을 완전히 만들 수 있다.
// 로그인하면 그 기록들이 계정으로 옮겨진다 (login.js 참고).
import { request } from './api.js'
import { getToken } from './auth.js'
import { createGuestRecord, findSimilarGuestRecords } from './guestStore.js'
import { listProjects, createProject } from './projects.js'
import { renderNavbar } from './navbar.js'
// "해결 여부" 토글과 "공개 범위" 선택은 수정 화면과 똑같이 동작해야 해서 recordForm.js 에 모아 두고 가져다 쓴다
import { setFormRecordType, isResolvedChecked, solutionValue, isPublicSelected } from './recordForm.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
}

const form = document.getElementById('record-form')
const errorText = document.getElementById('error-text')
const projectSelect = document.getElementById('project-select')
const newProjectName = document.getElementById('new-project-name')

// 에러 기록 / 명령어·팁 전환.
// 화면은 하나뿐이고, 어떤 탭을 골랐는지에 따라 일부 입력칸(에러 메시지/원인/해결 여부)을
// 숨기고 "해결 방법" 라벨을 "내용"으로 바꾸는 식으로 겉모습만 바꾼다. 실제로 서버에 보낼 때는
// recordType 값을 body.record_type 으로 같이 보내서 어떤 종류인지 알려준다.
let recordType = 'error'
const typeErrorBtn = document.getElementById('type-error')
const typeNoteBtn = document.getElementById('type-note')
const errorOnlyFields = document.getElementById('error-only-fields')
const isResolvedRow = document.getElementById('is-resolved-row')
const solutionLabel = document.getElementById('solution-label')
const solutionInput = document.getElementById('solution')
const pageSubtitle = document.getElementById('page-subtitle')

// 탭 버튼의 active 표시, 입력칸 보이기/숨기기, 안내 문구 전부를 한 곳에서 처리한다
function setRecordType(type) {
  recordType = type
  const isNote = type === 'note'
  typeErrorBtn.classList.toggle('active', !isNote)
  typeNoteBtn.classList.toggle('active', isNote)
  errorOnlyFields.hidden = isNote
  isResolvedRow.hidden = isNote
  // 유형이 바뀌면 해결 방법 칸의 잠금 여부도 달라진다 (에러 기록 + 토글 OFF 일 때만 잠김) — recordForm.js 에 알려준다
  setFormRecordType(type)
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

// 기존 프로젝트들을 "미분류" 와 "+ 새 프로젝트 만들기" 사이에 끼워 넣는다.
// listProjects() 는 비동기(서버면 fetch, 게스트면 즉시지만 async 함수라 항상 Promise)라서
// .then 으로 받는다 — 페이지가 먼저 보이고, 목록이 도착하면 그제서야 옵션이 채워진다.
listProjects().then((projects) => {
  const newOption = projectSelect.querySelector('option[value="__new__"]')
  for (const p of projects) {
    const option = document.createElement('option')
    option.value = p.project_id
    option.textContent = p.name
    projectSelect.insertBefore(option, newOption)
  }
})

// "+ 새 프로젝트 만들기" 를 고르면 이름 입력칸을 보여주고 바로 포커스를 준다
projectSelect.addEventListener('change', () => {
  newProjectName.hidden = projectSelect.value !== '__new__'
  if (!newProjectName.hidden) newProjectName.focus()
})

// 제목/에러 메시지를 입력하는 동안 비슷한 과거 기록을 찾아 보여준다
const titleInput = document.getElementById('title')
const errorMessageInput = document.getElementById('error_message')
const similarPanel = document.getElementById('similar-panel')
const similarList = document.getElementById('similar-list')

// 디바운스: 글자를 한 자 칠 때마다 서버에 요청을 보내면 낭비가 심하다.
// 입력이 delay(ms) 동안 멈췄을 때만 실제로 fn 을 실행하도록 타이머를 매번 새로 건다.
function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

// 지금까지 입력한 제목+에러 메시지로 비슷한 기록을 찾아서 목록에 그려 넣는다.
// 로그인 상태면 서버에, 게스트면 로컬(findSimilarGuestRecords)에 물어본다 — 결과 모양은 동일하다.
async function updateSimilar() {
  if (recordType === 'note') {
    // 명령어·팁은 "에러를 다시 만난 것"이 아니므로 추천 자체를 꺼 둔다
    similarPanel.hidden = true
    return
  }
  const text = `${titleInput.value} ${errorMessageInput.value}`.trim()
  const matches = text ? (getToken() ? await request(`/records/similar?q=${encodeURIComponent(text)}`) : findSimilarGuestRecords(text)) : []

  similarList.innerHTML = ''
  similarPanel.hidden = matches.length === 0
  for (const m of matches) {
    const li = document.createElement('li')
    const link = document.createElement('a')
    link.href = `detail.html?id=${m.record_id}`
    // 새 탭으로 열어서, 지금 작성 중인 폼 내용이 날아가지 않게 한다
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

form.addEventListener('submit', async (e) => {
  e.preventDefault() // 기본 폼 제출(페이지 새로고침)을 막고, 대신 fetch 로 직접 보낸다
  errorText.hidden = true

  // 태그/기술 스택은 "a, b, c" 처럼 쉼표로 구분해서 입력받으므로, 공백을 지우고
  // 빈 항목(연속 쉼표 등으로 생긴 "")은 걸러내서 배열로 만든다
  const body = {
    record_type: recordType,
    title: document.getElementById('title').value,
    error_message: document.getElementById('error_message').value,
    cause: document.getElementById('cause').value,
    solution: solutionValue(), // 토글이 OFF(해결되지 않음)면 빈 문자열이 들어간다
    code_snippet: document.getElementById('code_snippet').value,
    reference_link: document.getElementById('reference_link').value,
    is_resolved: isResolvedChecked(), // 토글 ON → true, OFF → false (DB 의 is_resolved 컬럼)
    is_public: isPublicSelected(), // 🌐 전체공개 → true, 🔒 나만보기(기본) → false (DB 의 is_public 컬럼, 게스트는 항상 false)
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
    // "+ 새 프로젝트 만들기" 를 고른 상태로 저장하면, 기록을 만들기 전에 프로젝트부터 먼저 만들고
    // 그 id 를 기록에 붙인다. 기존 프로젝트를 골랐으면 그 값을, 아무것도 안 골랐으면 null(미분류)을 쓴다.
    if (projectSelect.value === '__new__') {
      const project = await createProject(newProjectName.value)
      body.project_id = project.project_id
    } else {
      body.project_id = projectSelect.value || null
    }

    // 로그인 안 한 상태면 이 브라우저에만 저장한다
    const saved = getToken() ? await request('/records', { method: 'POST', body }) : createGuestRecord(body)
    window.location.href = `detail.html?id=${saved.record_id}`
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})
