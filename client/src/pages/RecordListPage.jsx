// 기록 목록 + 키워드/태그 검색 화면.
// 로그인했으면 서버(계정)의 기록을, 안 했으면(게스트) 이 브라우저에 저장된 기록을 보여준다.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { request } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { listGuestRecords } from '../api/guestStore.js'

export default function RecordListPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [records, setRecords] = useState([])
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const [error, setError] = useState('')

  async function load(query = q, tagName = tag) {
    try {
      if (token) {
        const params = new URLSearchParams()
        if (query) params.set('q', query)
        if (tagName) params.set('tag', tagName)
        setRecords(await request(`/records?${params}`))
      } else {
        setRecords(listGuestRecords({ q: query, tag: tagName }))
      }
    } catch (err) {
      setError(err.message)
    }
  }

  // 로그인 상태가 바뀌면(로그인/로그아웃) 그에 맞는 목록을 다시 불러온다
  useEffect(() => {
    load('', '')
  }, [token])

  function search(e) {
    e.preventDefault()
    load()
  }

  // 태그를 누르면 그 태그로 바로 검색한다
  function pickTag(name) {
    setTag(name)
    load(q, name)
  }

  return (
    <div className="db-container" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 className="db-page-title">내 에러 기록</h1>
        <p className="db-page-subtitle">같은 에러를 또 만나지 않도록, 원인과 해결 방법을 모아둡니다.</p>
      </div>

      {!token && (
        <div className="db-notice">
          게스트 모드예요. 지금 보이는 기록은 이 브라우저에만 저장돼 있어요.{' '}
          <Link to="/login">로그인</Link>하면 계정으로 옮겨서 다른 기기에서도 볼 수 있어요.
        </div>
      )}

      <form onSubmit={search} className="db-search-row">
        <div className="db-search-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="var(--muted-soft)" strokeWidth="2" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="var(--muted-soft)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input placeholder="키워드로 검색 (예: CORS, 타입 에러...)" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="db-tag-pill">
          <input placeholder="태그" value={tag} onChange={(e) => setTag(e.target.value)} />
        </div>
        <button type="submit" className="db-btn db-btn-pill" style={{ background: 'var(--ink)', color: 'var(--on-primary)' }}>
          검색
        </button>
      </form>

      {error && <p className="db-error-text">{error}</p>}

      {records.length === 0 ? (
        <p className="db-page-subtitle">
          기록이 없습니다. <Link to="/records/new">새 기록</Link>을 작성해보세요.
        </p>
      ) : (
        <div className="db-grid">
          {records.map((r) => (
            <div
              key={r.record_id}
              className="db-card"
              role="link"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/records/${r.record_id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/records/${r.record_id}`)
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)' }}>{r.title}</span>
                <span className={`db-status ${r.is_resolved ? 'db-status-resolved' : 'db-status-open'}`}>
                  {r.is_resolved ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M18 6 6 18M6 6l12 12" stroke="var(--muted-soft)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                  {r.is_resolved ? '해결됨' : '미해결'}
                </span>
              </div>
              {r.encounter_count > 0 && <span className="db-count-badge">다시 만남 {r.encounter_count}회</span>}
              <div className="db-tag-row">
                {r.tags.map((t) => (
                  <button
                    key={t}
                    className="db-tag"
                    onClick={(e) => {
                      e.stopPropagation()
                      pickTag(t)
                    }}
                  >
                    #{t}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
