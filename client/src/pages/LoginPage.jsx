// 로그인 / 회원가입 화면 (한 화면에서 전환).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { request } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { countGuestRecords, syncGuestRecordsToServer } from '../api/guestStore.js'

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', nickname: '' })
  const [error, setError] = useState('')
  const { saveLogin } = useAuth()
  const navigate = useNavigate()
  const guestRecordCount = countGuestRecords()

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      if (isRegister) await request('/auth/register', { method: 'POST', body: form })
      // 가입 직후에도 바로 로그인한다
      const data = await request('/auth/login', { method: 'POST', body: form })
      saveLogin(data)

      // 게스트로 작성해둔 기록이 있으면 로그인하자마자 전부 계정으로 옮긴다
      await syncGuestRecordsToServer(request)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="db-auth-wrap">
      <div style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 21, fontWeight: 700 }}>🐞 DejaBug</span>
          <span style={{ fontSize: 14, color: 'var(--muted)', textAlign: 'center' }}>
            개발 중 만난 에러의 원인과 해결 방법을 기록하는 노트
          </span>
        </div>

        <form onSubmit={submit} className="db-auth-card">
          <div className="db-auth-tabs">
            <button type="button" className={`db-auth-tab ${!isRegister ? 'active' : ''}`} onClick={() => setIsRegister(false)}>
              로그인
            </button>
            <button type="button" className={`db-auth-tab ${isRegister ? 'active' : ''}`} onClick={() => setIsRegister(true)}>
              회원가입
            </button>
          </div>

          {guestRecordCount > 0 && (
            <div className="db-notice">✏️ 게스트로 작성한 기록이 {guestRecordCount}개 있어요. 로그인하면 계정으로 옮겨집니다.</div>
          )}

          <div className="db-field">
            <label className="db-label" htmlFor="email">이메일</label>
            <input className="db-input" id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={change} />
          </div>
          <div className="db-field">
            <label className="db-label" htmlFor="password">비밀번호</label>
            <input className="db-input" id="password" name="password" type="password" placeholder="••••••••" value={form.password} onChange={change} />
          </div>
          {isRegister && (
            <div className="db-field">
              <label className="db-label" htmlFor="nickname">닉네임</label>
              <input className="db-input" id="nickname" name="nickname" placeholder="닉네임" value={form.nickname} onChange={change} />
            </div>
          )}

          {error && <p className="db-error-text" style={{ margin: 0 }}>{error}</p>}

          <button type="submit" className="db-btn db-btn-primary" style={{ height: 48 }}>
            {isRegister ? '가입하기' : '로그인'}
          </button>

          <div style={{ height: 1, background: 'var(--hairline-soft)' }} />

          <Link to="/records/new" style={{ fontSize: 14, textAlign: 'center', fontWeight: 500 }}>
            로그인 없이 게스트로 메모 작성하기 →
          </Link>
        </form>

        <Link to="/" style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
          ← 게스트로 기록 둘러보기
        </Link>
      </div>
    </div>
  )
}
