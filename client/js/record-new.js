// 새 기록 작성 화면.
// 로그인 안 한 게스트는 이 브라우저(localStorage)에 기록을 완전히 만들 수 있다.
// 로그인하면 그 기록들이 계정으로 옮겨진다 (login.js 참고).
import { request } from './api.js'
import { getToken } from './auth.js'
import { createGuestRecord, findSimilarGuestRecords } from './guestStore.js'
import { listProjects, createProject } from './projects.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
}

const form = document.getElementById('record-form')
const errorText = document.getElementById('error-text')
const projectSelect = document.getElementById('project-select')
const newProjectName = document.getElementById('new-project-name')

// 에러 기록 / 명령어·팁 전환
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

// 기존 프로젝트들을 "미분류" 와 "+ 새 프로젝트 만들기" 사이에 끼워 넣는다
listProjects().then((projects) => {
  const newOption = projectSelect.querySelector('option[value="__new__"]')
  for (const p of projects) {
    const option = document.createElement('option')
    option.value = p.project_id
    option.textContent = p.name
    projectSelect.insertBefore(option, newOption)
  }
})

projectSelect.addEventListener('change', () => {
  newProjectName.hidden = projectSelect.value !== '__new__'
  if (!newProjectName.hidden) newProjectName.focus()
})

// 제목/에러 메시지를 입력하는 동안 비슷한 과거 기록을 찾아 보여준다
const titleInput = document.getElementById('title')
const errorMessageInput = document.getElementById('error_message')
const similarPanel = document.getElementById('similar-panel')
const similarList = document.getElementById('similar-list')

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
  const matches = text ? (getToken() ? await request(`/records/similar?q=${encodeURIComponent(text)}`) : findSimilarGuestRecords(text)) : []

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

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  errorText.hidden = true

  const body = {
    record_type: recordType,
    title: document.getElementById('title').value,
    error_message: document.getElementById('error_message').value,
    cause: document.getElementById('cause').value,
    solution: document.getElementById('solution').value,
    code_snippet: document.getElementById('code_snippet').value,
    reference_link: document.getElementById('reference_link').value,
    is_resolved: document.getElementById('is_resolved').checked,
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

    // 로그인 안 한 상태면 이 브라우저에만 저장한다
    const saved = getToken() ? await request('/records', { method: 'POST', body }) : createGuestRecord(body)
    window.location.href = `detail.html?id=${saved.record_id}`
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})
