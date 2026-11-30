// 로그인 / 회원가입 화면 (한 화면에서 전환).
import { request } from './api.js'
import { saveLogin } from './auth.js'
import { countGuestRecords, syncGuestRecordsToServer } from './guestStore.js'

const form = document.getElementById('auth-form')
const tabLogin = document.getElementById('tab-login')
const tabRegister = document.getElementById('tab-register')
const nicknameField = document.getElementById('nickname-field')
const submitBtn = document.getElementById('submit-btn')
const guestNotice = document.getElementById('guest-notice')
const errorText = document.getElementById('error-text')

let isRegister = false

// 로그인/회원가입 탭 전환. 폼은 한 개만 두고, 탭에 따라 닉네임 입력칸 보이기/숨기기와
// 버튼 글자만 바꾼다 (실제로 다른 화면으로 이동하지 않는다).
function setMode(register) {
  isRegister = register
  tabLogin.classList.toggle('active', !register)
  tabRegister.classList.toggle('active', register)
  nicknameField.hidden = !register
  submitBtn.textContent = register ? '가입하기' : '로그인'
}

tabLogin.addEventListener('click', () => setMode(false))
tabRegister.addEventListener('click', () => setMode(true))

// 게스트로 작성해둔 기록이 있으면 안내 배너를 띄운다
const guestRecordCount = countGuestRecords()
if (guestRecordCount > 0) {
  guestNotice.hidden = false
  guestNotice.textContent = `✏️ 게스트로 작성한 기록이 ${guestRecordCount}개 있어요. 로그인하면 계정으로 옮겨집니다.`
}

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  errorText.hidden = true

  const body = {
    email: document.getElementById('email').value,
    password: document.getElementById('password').value,
    nickname: document.getElementById('nickname').value,
  }

  try {
    // 회원가입 탭이면 가입 요청을 먼저 보내고, 그 다음 (가입이든 로그인 탭이든) 항상 로그인까지 한다.
    // 그래야 가입하자마자 바로 토큰을 받아서 들어갈 수 있다 (따로 "가입 완료, 로그인해주세요" 화면이 없다).
    if (isRegister) await request('/auth/register', { method: 'POST', body })
    const data = await request('/auth/login', { method: 'POST', body })
    saveLogin(data) // 토큰/닉네임을 localStorage 에 저장 → 이제 "로그인 모드"가 된다

    // 게스트로 작성해둔 기록이 있으면 로그인하자마자 전부 계정으로 옮긴다
    await syncGuestRecordsToServer(request)
    window.location.href = 'index.html'
  } catch (err) {
    errorText.textContent = err.message
    errorText.hidden = false
  }
})
