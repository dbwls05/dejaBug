// 새 기록 작성 화면.
// 로그인 안 한 게스트는 이 브라우저(localStorage)에 기록을 완전히 만들 수 있다.
// 로그인하면 그 기록들이 계정으로 옮겨진다 (login.js 참고).
import { request } from './api.js'
import { getToken } from './auth.js'
import { createGuestRecord } from './guestStore.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

const guestNotice = document.getElementById('guest-notice')
if (!getToken()) {
  guestNotice.hidden = false
}

const form = document.getElementById('record-form')
const errorText = document.getElementById('error-text')

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  errorText.hidden = true

  const body = {
    title: document.getElementById('title').value,
    error_message: document.getElementById('error_message').value,
    cause: document.getElementById('cause').value,
    solution: document.getElementById('solution').value,
    is_resolved: document.getElementById('is_resolved').checked,
    tags: document
      .getElementById('tags')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean),
  }

  try {
    // 로그인 안 한 상태면 이 브라우저에만 저장한다
    const saved = getToken() ? await request('/records', { method: 'POST', body }) : createGuestRecord(body)
    window.location.href = `detail.html?id=${saved.record_id}`
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})
