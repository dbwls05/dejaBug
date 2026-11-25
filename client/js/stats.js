// 통계 화면: 태그별, 월별, 자주 다시 만난 에러 TOP 5. 로그인해야만 볼 수 있다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

if (!getToken()) {
  window.location.href = 'login.html'
}

const loadingText = document.getElementById('loading-text')
const errorText = document.getElementById('error-text')
const statsContent = document.getElementById('stats-content')

function showError(message) {
  loadingText.hidden = true
  statsContent.hidden = true
  errorText.hidden = false
  errorText.textContent = message
}

function render(stats) {
  loadingText.hidden = true
  errorText.hidden = true
  statsContent.hidden = false

  const maxTagCount = Math.max(1, ...stats.byTag.map((t) => t.count))
  const maxMonthCount = Math.max(1, ...stats.byMonth.map((m) => m.count))

  const tagBars = document.getElementById('tag-bars')
  tagBars.innerHTML = ''
  if (stats.byTag.length === 0) {
    const span = document.createElement('span')
    span.className = 'db-page-subtitle'
    span.textContent = '데이터가 없습니다.'
    tagBars.append(span)
  } else {
    for (const t of stats.byTag) {
      const row = document.createElement('div')
      row.className = 'db-bar-row'

      const label = document.createElement('span')
      label.className = 'db-bar-label'
      label.textContent = `#${t.name}`

      const track = document.createElement('div')
      track.className = 'db-bar-track'
      const fill = document.createElement('div')
      fill.className = 'db-bar-fill'
      fill.style.width = `${(t.count / maxTagCount) * 100}%`
      track.append(fill)

      const value = document.createElement('span')
      value.className = 'db-bar-value'
      value.textContent = t.count

      row.append(label, track, value)
      tagBars.append(row)
    }
  }

  const monthBars = document.getElementById('month-bars')
  monthBars.innerHTML = ''
  if (stats.byMonth.length === 0) {
    const span = document.createElement('span')
    span.className = 'db-page-subtitle'
    span.textContent = '데이터가 없습니다.'
    monthBars.append(span)
  } else {
    for (const m of stats.byMonth) {
      const col = document.createElement('div')
      col.style.cssText = 'display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; flex: 1; height: 100%;'

      const bar = document.createElement('div')
      bar.style.cssText = `width: 100%; max-width: 36px; height: ${Math.max(6, (m.count / maxMonthCount) * 100)}%; background: linear-gradient(180deg, var(--primary), var(--success)); border-radius: 6px 6px 0 0;`

      const label = document.createElement('span')
      label.style.cssText = 'font-size: 12px; color: var(--muted);'
      label.textContent = m.month

      col.append(bar, label)
      monthBars.append(col)
    }
  }

  const topList = document.getElementById('top-encountered')
  topList.innerHTML = ''
  if (stats.topEncountered.length === 0) {
    const span = document.createElement('span')
    span.className = 'db-page-subtitle'
    span.textContent = '데이터가 없습니다.'
    topList.append(span)
  } else {
    stats.topEncountered.forEach((r, i) => {
      const li = document.createElement('li')
      li.style.cssText = 'display: flex; align-items: center; gap: 14px;'

      const badge = document.createElement('span')
      badge.className = `db-rank-badge ${i === 0 ? 'first' : ''}`
      badge.textContent = i + 1

      const link = document.createElement('a')
      link.href = `records/detail.html?id=${r.record_id}`
      link.style.cssText = 'flex: 1; font-size: 14px; color: var(--ink);'
      link.textContent = r.title

      const count = document.createElement('span')
      count.style.cssText = 'font-size: 13px; color: var(--muted);'
      count.textContent = `${r.count}회`

      li.append(badge, link, count)
      topList.append(li)
    })
  }
}

request('/stats')
  .then(render)
  .catch((err) => showError(err.message))
