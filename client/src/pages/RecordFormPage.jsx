// 기록 작성 / 수정 화면. 주소에 id 가 있으면 수정, 없으면 새로 작성.
// 로그인 안 한 게스트는 이 브라우저(localStorage)에 기록을 완전히 만들고 수정할 수 있다.
// 로그인하면 그 기록들이 계정으로 옮겨진다 (LoginPage 참고).
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { request } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { isGuestId, createGuestRecord, updateGuestRecord, getGuestRecord } from '../api/guestStore.js'

const empty = { title: '', error_message: '', cause: '', solution: '', is_resolved: false, tags: '' }

export default function RecordFormPage() {
  const { id } = useParams()
  const { token } = useAuth()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // 수정이면 기존 내용을 불러온다 (태그는 쉼표로 이어 붙여 입력칸에 보여준다)
  useEffect(() => {
    if (!id) return
    if (isGuestId(id)) {
      try {
        const r = getGuestRecord(id)
        setForm({ ...r, tags: r.tags.join(', ') })
      } catch (err) {
        setError(err.message)
      }
      return
    }
    // 서버에 있는 기록인데 로그인이 안 돼 있으면 볼 수 없다
    if (!token) {
      navigate('/login')
      return
    }
    request(`/records/${id}`)
      .then((r) => setForm({ ...r, tags: r.tags.join(', ') }))
      .catch((err) => setError(err.message))
  }, [id, token, navigate])

  const change = (e) => {
    const { name, type, value, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const body = { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }

    // 로그인 안 한 상태에서 새로 쓰거나 게스트 기록을 수정하는 경우: 이 브라우저에만 저장한다
    if (!token && (!id || isGuestId(id))) {
      try {
        const saved = id ? updateGuestRecord(id, body) : createGuestRecord(body)
        navigate(`/records/${saved.record_id}`)
      } catch (err) {
        setError(err.message)
      }
      return
    }

    try {
      const saved = id
        ? await request(`/records/${id}`, { method: 'PUT', body })
        : await request('/records', { method: 'POST', body })
      navigate(`/records/${saved.record_id}`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="db-container-narrow">
      <div style={{ marginBottom: 24 }}>
        <h1 className="db-page-title">{id ? '기록 수정' : '새 기록'}</h1>
        <p className="db-page-subtitle">에러 메시지, 원인, 해결 방법을 남겨 두면 다음에 또 만나도 바로 찾을 수 있어요.</p>
      </div>

      {!token && (
        <div className="db-notice" style={{ marginBottom: 20 }}>
          <span>
            게스트 모드입니다. 지금 작성하는 기록은 <strong>이 브라우저에만</strong> 저장돼요.
            로그인하면 계정으로 옮겨져서 다른 기기에서도 볼 수 있어요.
          </span>
        </div>
      )}

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="db-field">
          <label className="db-label" htmlFor="title">제목</label>
          <input className="db-input" id="title" name="title" placeholder="예: CORS 에러 — Access-Control-Allow-Origin 없음" value={form.title} onChange={change} />
        </div>
        <div className="db-field">
          <label className="db-label" htmlFor="error_message">에러 메시지</label>
          <textarea className="db-textarea db-mono" id="error_message" name="error_message" rows={3} placeholder="콘솔/로그에 찍힌 에러 메시지를 그대로 붙여넣으세요" value={form.error_message ?? ''} onChange={change} />
        </div>
        <div className="db-field">
          <label className="db-label" htmlFor="cause">원인</label>
          <textarea className="db-textarea" id="cause" name="cause" rows={3} placeholder="왜 이 에러가 발생했는지" value={form.cause ?? ''} onChange={change} />
        </div>
        <div className="db-field">
          <label className="db-label" htmlFor="solution">해결 방법</label>
          <textarea className="db-textarea" id="solution" name="solution" rows={3} placeholder="어떻게 해결했는지" value={form.solution ?? ''} onChange={change} />
        </div>
        <div className="db-field">
          <label className="db-label" htmlFor="tags">태그</label>
          <input className="db-input" id="tags" name="tags" placeholder="쉼표로 구분: react, cors" value={form.tags} onChange={change} />
        </div>

        <label className="db-checkbox-row">
          <input name="is_resolved" type="checkbox" checked={!!form.is_resolved} onChange={change} />
          해결됨
        </label>

        {error && <p className="db-error-text" style={{ margin: 0 }}>{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="submit" className="db-btn db-btn-primary">저장</button>
        </div>
      </form>
    </div>
  )
}
