// 통계 화면: 태그별, 월별, 자주 다시 만난 에러 TOP 5.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { request } from '../api/client.js'

export default function StatsPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    request('/stats').then(setStats).catch((err) => setError(err.message))
  }, [])

  if (error) return <p className="db-error-text" style={{ padding: 24 }}>{error}</p>
  if (!stats) return <p className="db-page-subtitle" style={{ padding: 24 }}>불러오는 중...</p>

  const maxTagCount = Math.max(1, ...stats.byTag.map((t) => t.count))
  const maxMonthCount = Math.max(1, ...stats.byMonth.map((m) => m.count))

  return (
    <div className="db-container" style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      <h1 className="db-page-title">통계</h1>

      <div className="db-grid">
        <div className="db-card">
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>태그별 기록 수</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {stats.byTag.length === 0 && <span className="db-page-subtitle">데이터가 없습니다.</span>}
            {stats.byTag.map((t) => (
              <div key={t.name} className="db-bar-row">
                <span className="db-bar-label">#{t.name}</span>
                <div className="db-bar-track">
                  <div className="db-bar-fill" style={{ width: `${(t.count / maxTagCount) * 100}%` }} />
                </div>
                <span className="db-bar-value">{t.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="db-card">
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>월별 기록 수</h2>
          {stats.byMonth.length === 0 ? (
            <span className="db-page-subtitle">데이터가 없습니다.</span>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 140, paddingTop: 10 }}>
              {stats.byMonth.map((m) => (
                <div key={m.month} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 6, flex: 1, height: '100%' }}>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 36,
                      height: `${Math.max(6, (m.count / maxMonthCount) * 100)}%`,
                      background: 'var(--primary)',
                      borderRadius: '6px 6px 0 0',
                    }}
                  />
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>{m.month}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="db-card" style={{ maxWidth: 560 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>자주 다시 만난 에러 TOP 5</h2>
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {stats.topEncountered.length === 0 && <span className="db-page-subtitle">데이터가 없습니다.</span>}
          {stats.topEncountered.map((r, i) => (
            <li key={r.record_id} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span className={`db-rank-badge ${i === 0 ? 'first' : ''}`}>{i + 1}</span>
              <Link to={`/records/${r.record_id}`} style={{ flex: 1, fontSize: 14, color: 'var(--ink)' }}>{r.title}</Link>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{r.count}회</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
