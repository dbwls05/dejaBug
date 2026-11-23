// 화면 주소(라우트) 목록. 주소에 따라 어떤 페이지를 보여줄지 정한다.
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RecordListPage from './pages/RecordListPage.jsx'
import RecordFormPage from './pages/RecordFormPage.jsx'
import RecordDetailPage from './pages/RecordDetailPage.jsx'
import StatsPage from './pages/StatsPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Layout />}>
        {/* 목록, 새 기록 작성/수정, 상세는 게스트도 쓸 수 있다 (게스트 기록은 이 브라우저에만 저장).
            단, 서버(계정)에 있는 기록은 각 페이지가 자체적으로 로그인 여부를 확인한다 */}
        <Route path="/" element={<RecordListPage />} />
        <Route path="/records/new" element={<RecordFormPage />} />
        <Route path="/records/:id" element={<RecordDetailPage />} />
        <Route path="/records/:id/edit" element={<RecordFormPage />} />
        <Route path="/stats" element={<RequireAuth><StatsPage /></RequireAuth>} />
      </Route>
    </Routes>
  )
}

export default App
