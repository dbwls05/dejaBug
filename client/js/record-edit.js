// 기록 수정 화면. new.html(record-new.js)과 거의 같은 폼이지만,
// 기존 값을 불러와 채워 넣고, 저장할 때 POST 대신 PUT 을 쓴다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { isGuestId, getGuestRecord, updateGuestRecord, findSimilarGuestRecords } from './guestStore.js'
import { listProjects, createProject } from './projects.js'
import { renderNavbar } from './navbar.js'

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

projectSelect.addEventListener('change', () => {
  newProjectName.hidden = projectSelect.value !== '__new__'
  if (!newProjectName.hidden) newProjectName.focus()
})

// 제목/에러 메시지를 입력하는 동안 비슷한 과거 기록을 찾아 보여준다 (수정 중인 기록 자신은 제외)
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

// 프로젝트 목록 불러오기와 기존 기록 불러오기를 같이 진행한 뒤, 둘 다 끝나면 화면을 채운다
let currentProjectId = ''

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

async function loadRecord() {
  // 서버에 있는 기록인데 로그인이 안 돼 있으면 볼 수 없다
  if (!guest && !getToken()) {
    window.location.href = '../login.html'
    return
  }
  const record = guest ? getGuestRecord(id) : await request(`/records/${id}`)

  currentProjectId = record.project_id || ''
  setRecordType(record.record_type || 'error')
  titleInput.value = record.title
  errorMessageInput.value = record.error_message || ''
  document.getElementById('cause').value = record.cause || ''
  solutionInput.value = record.solution || ''
  document.getElementById('code_snippet').value = record.code_snippet || ''
  document.getElementById('reference_link').value = record.reference_link || ''
  document.getElementById('tech_stacks').value = (record.tech_stacks || []).join(', ')
  document.getElementById('tags').value = (record.tags || []).join(', ')
  document.getElementById('is_resolved').checked = !!record.is_resolved
}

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
