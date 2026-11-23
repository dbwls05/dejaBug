// 기록 상세 화면: 내용 보기, "또 만났다" 기록, 수정·삭제.
// 주소의 id 가 "guest-..." 면 게스트 기록(이 브라우저에만 저장)이고, 숫자면 서버(계정)에 있는 기록이다.
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { request } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { isGuestId, getGuestRecord, addGuestEncounter, deleteGuestRecord } from '../api/guestStore.js'

export default function RecordDetailPage() {
  const { id } = useParams()
  const { token } = useAuth()
  const [record, setRecord] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const guest = isGuestId(id)

  const load = useCallback(() => {
    if (guest) {
      try {
        setRecord(getGuestRecord(id))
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
    request(`/records/${id}`).then(setRecord).catch((err) => setError(err.message))
  }, [id, guest, token, navigate])

  useEffect(load, [load])

  async function encounter() {
    if (guest) {
      try {
        setRecord(addGuestEncounter(id))
      } catch (err) {
        setError(err.message)
      }
      return
    }
    await request(`/records/${id}/encounters`, { method: 'POST', body: {} })
    load() // 횟수를 다시 불러온다
  }

  async function remove() {
    if (!confirm('정말 삭제할까요?')) return
    if (guest) {
      deleteGuestRecord(id)
      navigate('/')
      return
    }
    await request(`/records/${id}`, { method: 'DELETE' })
    navigate('/')
  }

  if (error) return <p className="db-error-text" style={{ padding: 24 }}>{error}</p>
  if (!record) return <p className="db-page-subtitle" style={{ padding: 24 }}>불러오는 중...</p>

  return (
    <div className="db-container-narrow" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Link to="/" style={{ fontSize: 13, color: 'var(--muted)' }}>← 목록으로</Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 500 }}>{record.title}</h1>
          <span className={`db-status ${record.is_resolved ? 'db-status-resolved' : 'db-status-open'}`}>
            {record.is_resolved ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" stroke="var(--muted-soft)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {record.is_resolved ? '해결됨' : '미해결'}
          </span>
        </div>
        <div className="db-tag-row">
          {record.tags.length === 0 ? (
            <span className="db-page-subtitle">태그 없음</span>
          ) : (
            record.tags.map((t) => <span key={t} className="db-tag" style={{ cursor: 'default' }}>#{t}</span>)
          )}
        </div>
        {guest && (
          <div className="db-notice">게스트 기록입니다. 이 브라우저에만 저장돼 있어요. <Link to="/login">로그인</Link>하면 계정으로 옮길 수 있어요.</div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>에러 메시지</h2>
        <pre className="db-mono" style={{ margin: 0, borderRadius: 8, padding: 16, fontSize: 14, color: 'var(--error-text)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
          {record.error_message}
        </pre>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>원인</h2>
        <p style={{ margin: 0, fontSize: 16, color: 'var(--body-text)', lineHeight: 1.6 }}>{record.cause}</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>해결 방법</h2>
        <p style={{ margin: 0, fontSize: 16, color: 'var(--body-text)', lineHeight: 1.6 }}>{record.solution}</p>
      </div>

      <div style={{ height: 1, background: 'var(--hairline-soft)' }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>다시 만난 횟수: {record.encounters.length}회</h2>
          <button onClick={encounter} className="db-btn db-btn-primary db-btn-pill db-btn-sm">또 만났다!</button>
        </div>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {record.encounters.map((e) => (
            <li key={e.encounter_id} style={{ fontSize: 14, color: 'var(--muted)' }}>
              {new Date(e.encountered_at).toLocaleString()}
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <Link to={`/records/${id}/edit`} className="db-btn db-btn-outline db-btn-sm">수정</Link>
        <button onClick={remove} className="db-btn db-btn-danger db-btn-sm">삭제</button>
      </div>
    </div>
  )
}
