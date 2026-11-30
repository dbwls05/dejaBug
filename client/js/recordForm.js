// 새 기록(record-new.js)과 수정(record-edit.js) 화면이 같이 쓰는 폼 조각:
//   1) "해결 여부" ON/OFF 토글 — OFF 면 해결 방법 칸을 숨기고 입력도 막는다
//   2) "공개 범위" 선택 — 🔒 나만보기(기본) / 🌐 전체공개
// 두 화면의 HTML 에 같은 id 를 가진 요소들이 있기 때문에, 이 파일을 import 하기만 하면
// 아래 코드가 바로 그 요소들을 찾아서 이벤트를 연결한다. 각 화면은 export 된 함수로 값만 읽고 쓴다.
// (type="module" 스크립트는 HTML 을 다 읽은 뒤에 실행되므로, 파일 맨 위에서 getElementById 를 해도 요소가 이미 있다)
import { getToken } from './auth.js'

// ───────────── 1) 해결 여부 토글 ─────────────

const resolvedInput = document.getElementById('is_resolved') // 토글의 실제 값을 들고 있는 체크박스 (CSS 로 투명하게 숨겨 둠)
const resolvedState = document.getElementById('is-resolved-state') // 토글 옆의 "ON · 해결됨 / OFF · 해결되지 않음" 글자
const solutionField = document.getElementById('solution-field') // 해결 방법 라벨 + 입력칸을 감싼 영역 (통째로 숨긴다)
const solutionInput = document.getElementById('solution') // 해결 방법 textarea

// 지금 폼이 에러 기록('error')인지 명령어·팁 노트('note')인지.
// 각 화면의 setRecordType 이 탭을 바꿀 때마다 setFormRecordType 으로 알려준다.
let recordType = 'error'

// 토글 상태(와 기록 유형)에 맞춰 화면을 다시 맞춘다. 토글을 누를 때, 유형 탭을 바꿀 때,
// 수정 화면에서 기존 값을 채울 때 — 상태가 바뀔 수 있는 모든 곳에서 이 함수 하나만 부른다.
function syncSolutionField() {
  const on = resolvedInput.checked
  resolvedState.textContent = on ? 'ON · 해결됨' : 'OFF · 해결되지 않음'
  resolvedState.classList.toggle('on', on) // 'on' 클래스가 붙으면 글자색이 초록색으로 바뀐다 (style.css 의 .db-toggle-state.on)

  // 에러 기록인데 토글이 OFF(아직 해결 못 함)면 해결 방법을 적을 수 없게 잠근다.
  // 명령어·팁 노트는 같은 칸을 "내용" 입력용으로 쓰고 해결 여부 개념도 없으므로 절대 잠그지 않는다.
  const locked = recordType === 'error' && !on
  solutionField.hidden = locked // 화면에서 숨기고
  solutionInput.disabled = locked // disabled 까지 걸어서 Tab 키 이동/입력도 막는다 (숨김만으로는 개발자도구로 다시 보일 수 있음)
}

// 사용자가 토글을 눌렀을 때. ON 으로 바꿔서 해결 방법 칸이 나타나면, 바로 입력할 수 있게 커서를 옮겨 준다.
resolvedInput.addEventListener('change', () => {
  syncSolutionField()
  if (!solutionField.hidden) solutionInput.focus()
})

// 에러 기록 / 명령어·팁 탭이 바뀌었을 때 각 화면이 호출한다
export function setFormRecordType(type) {
  recordType = type
  syncSolutionField()
}

// 수정 화면에서 DB 에 저장돼 있던 is_resolved 값으로 토글을 맞출 때 쓴다.
// (checked 를 코드로 바꾸면 change 이벤트가 안 생기므로, 화면 갱신을 직접 불러 줘야 한다)
export function setResolved(value) {
  resolvedInput.checked = !!value // DB 의 0/1 값도 !! 로 true/false 로 바꿔서 넣는다
  syncSolutionField()
}

// 저장할 때 body.is_resolved 로 보낼 값
export function isResolvedChecked() {
  return resolvedInput.checked
}

// 저장할 때 body.solution 으로 보낼 값.
// 잠긴(OFF) 상태라면 칸 안에 예전 글자가 남아 있더라도 빈 문자열을 보내서,
// "해결되지 않은 기록"에 해결 방법이 저장되지 않게 한다 (DB 의 is_resolved 와 내용이 서로 어긋나지 않도록).
export function solutionValue() {
  return solutionInput.disabled ? '' : solutionInput.value
}

// ───────────── 2) 공개 범위 선택 ─────────────

const visibilityField = document.getElementById('visibility-field') // "공개 범위" 라벨 + 버튼 두 개 + 안내 문구 전체
const privateBtn = document.getElementById('visibility-private') // 🔒 나만보기 버튼
const publicBtn = document.getElementById('visibility-public') // 🌐 전체공개 버튼
const visibilityHint = document.getElementById('visibility-hint') // 버튼 아래의 짧은 안내 문구

// 지금 선택된 공개 범위. 요구사항대로 기본값은 "나만보기"(false)다.
let isPublic = false

// isPublic 값에 맞춰 두 버튼 중 하나에만 active(선택됨) 표시를 하고 안내 문구를 바꾼다.
// 버튼 모양은 에러 기록/명령어·팁 탭과 같은 .db-auth-tab 스타일을 그대로 재사용했다.
function renderVisibility() {
  privateBtn.classList.toggle('active', !isPublic)
  publicBtn.classList.toggle('active', isPublic)
  visibilityHint.textContent = isPublic
    ? '다른 사용자와 게스트도 홈 화면에서 이 기록을 볼 수 있어요.'
    : '나만 볼 수 있어요.'
}

// 버튼을 누를 때, 그리고 수정 화면에서 DB 의 is_public 값을 채울 때 쓴다
export function setPublic(value) {
  isPublic = !!value
  renderVisibility()
}

// 저장할 때 body.is_public 으로 보낼 값.
// 게스트 기록은 서버가 아니라 이 브라우저(localStorage)에만 저장돼서 다른 사람에게 보여줄 방법이 없으므로,
// 로그인 안 한 상태라면 무엇이 선택돼 있든 항상 false(나만보기)를 돌려준다.
export function isPublicSelected() {
  return getToken() ? isPublic : false
}

privateBtn.addEventListener('click', () => setPublic(false))
publicBtn.addEventListener('click', () => setPublic(true))

// 게스트에게는 고를 수 없는 선택지를 보여주지 않도록 "공개 범위" 영역 전체를 숨긴다
if (!getToken()) visibilityField.hidden = true

// 페이지가 처음 열렸을 때의 초기 상태(토글 OFF → 해결 방법 숨김, 나만보기 선택)를 화면에 반영한다
syncSolutionField()
renderVisibility()
