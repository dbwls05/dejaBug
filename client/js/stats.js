// 통계 화면: 태그별, 월별, 자주 다시 만난 에러 TOP 5. 로그인해야만 볼 수 있다.
import { request } from './api.js'
import { getToken } from './auth.js'
import { renderNavbar } from './navbar.js'

renderNavbar()

// 통계는 로그인한 사용자(서버에 저장된 기록)만 볼 수 있다 — 게스트 기록은 이 브라우저에만
// 있어서 집계할 서버 데이터가 없기 때문. loggedIn 변수로 미리 기억해 뒀다가 아래에서
// request('/stats') 를 아예 안 보내게 막는다 (토큰 없이 보내봐야 서버가 401 로 거절할 뿐이다).
const loggedIn = !!getToken()
if (!loggedIn) {
  window.location.href = 'login.html'
}

const loadingText = document.getElementById('loading-text')
const errorText = document.getElementById('error-text')
const statsContent = document.getElementById('stats-content')
const tagMoreBtn = document.getElementById('tag-more-btn')

// 태그별 기록 수는 처음에 상위 몇 개만 보여주고, 나머지는 "더보기" 를 눌러야 펼쳐진다.
// 서버(statsService.getStats)가 이미 count 내림차순으로 정렬해서 보내주기 때문에
// 배열의 앞에서부터 TAG_PREVIEW_COUNT 개가 곧 "상위 5개" 다 (화면에서 따로 정렬할 필요가 없다).
const TAG_PREVIEW_COUNT = 5

// 지금 태그 목록이 전부 펼쳐져 있는지 여부. 버튼을 누를 때마다 true/false 를 뒤집는다.
let tagsExpanded = false

// 펼침 상태(tagsExpanded)에 맞춰 6번째 이후 막대들을 숨기거나 보이고, 버튼 문구도 바꾼다.
// 막대를 다시 그리지 않고 hidden 속성만 켜고 끄기 때문에, 서버에 다시 요청할 필요가 없다.
function updateTagRows() {
  // render() 에서 상위 5개 밖의 행에만 data-extra 속성을 붙여 뒀으므로, 그것들만 골라낸다
  const extraRows = document.querySelectorAll('#tag-bars [data-extra]')
  for (const row of extraRows) {
    row.hidden = !tagsExpanded
  }
  // 숨겨진 태그가 몇 개인지 버튼에 같이 보여줘서, 누르기 전에 얼마나 더 있는지 알 수 있게 한다
  tagMoreBtn.textContent = tagsExpanded ? '접기 ▲' : `더보기 (${extraRows.length}개) ▼`
  // 스크린 리더가 "펼쳐짐/접힘" 상태를 읽을 수 있도록 aria-expanded 도 같이 맞춰 준다
  tagMoreBtn.setAttribute('aria-expanded', String(tagsExpanded))
}

tagMoreBtn.addEventListener('click', () => {
  tagsExpanded = !tagsExpanded
  updateTagRows()
})

function showError(message) {
  loadingText.hidden = true
  statsContent.hidden = true
  errorText.hidden = false
  errorText.textContent = message
}

// 서버가 보내준 통계 데이터(태그별 개수, 월별 개수, 자주 다시 만난 기록 TOP5)를
// 막대그래프와 순위 목록 DOM 으로 그려 넣는다.
function render(stats) {
  loadingText.hidden = true
  errorText.hidden = true
  statsContent.hidden = false

  // 막대 길이를 "가장 큰 값 대비 몇 %" 로 계산하려고 최댓값을 미리 구해 둔다.
  // Math.max(1, ...) 로 최소 1을 보장하는 이유: 데이터가 하나도 없을 때 0으로 나누기를 피하려고.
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
    // forEach 의 두 번째 인자(i)는 0부터 시작하는 순번이다. 서버가 많은 순으로 정렬해 줬으니
    // i 가 TAG_PREVIEW_COUNT(5) 이상이면 "상위 5개 밖"의 태그라는 뜻이 된다.
    stats.byTag.forEach((t, i) => {
      const row = document.createElement('div')
      row.className = 'db-bar-row'
      // 상위 5개 밖의 행에는 표시(data-extra)를 달아 두고, 실제 숨김 처리는 updateTagRows 가 맡는다
      if (i >= TAG_PREVIEW_COUNT) row.dataset.extra = 'true'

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
    })
  }

  // 태그가 5개 이하라면 더 펼칠 게 없으므로 "더보기" 버튼 자체를 숨긴다.
  // 막대 길이(maxTagCount)는 숨겨진 태그까지 포함한 전체 기준이라, 펼쳤을 때도 비율이 그대로 맞는다.
  tagMoreBtn.hidden = stats.byTag.length <= TAG_PREVIEW_COUNT
  tagsExpanded = false // 새로 그릴 때는 항상 접힌 상태(상위 5개만)로 시작한다
  updateTagRows()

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
      bar.style.cssText = `width: 100%; max-width: 36px; height: ${Math.max(6, (m.count / maxMonthCount) * 100)}%; background: var(--primary); border-radius: 6px 6px 0 0;`

      const label = document.createElement('span')
      label.style.cssText = 'font-size: 12px; color: var(--muted);'
      label.textContent = m.month

      col.append(bar, label)
      monthBars.append(col)
    }
  }

  // 자주 다시 만난 에러 TOP 5: 순위 배지 + 제목 링크 + 횟수. forEach 의 두 번째 인자(i)가
  // 배열 인덱스라서, 이걸로 몇 등인지(i + 1)와 1등 강조(i === 0 → 'first' 클래스)를 처리한다.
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

if (loggedIn) {
  request('/stats')
    .then(render)
    .catch((err) => showError(err.message))
}
