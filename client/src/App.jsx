// 화면 주소(라우트) 목록. 주소에 따라 어떤 페이지를 보여줄지 정한다.
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RecordListPage from './pages/RecordListPage.jsx'
import RecordFormPage from './pages/RecordFormPage.jsx'
import RecordDetailPage from './pages/RecordDetailPage.jsx'
import StatsPage from './pages/StatsPage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* Layout 안의 페이지들은 로그인해야 볼 수 있다 */}
      <Route element={<Layout />}>
        <Route path="/" element={<RecordListPage />} />
        <Route path="/records/new" element={<RecordFormPage />} />
        <Route path="/records/:id" element={<RecordDetailPage />} />
        <Route path="/records/:id/edit" element={<RecordFormPage />} />
        <Route path="/stats" element={<StatsPage />} />
      </Route>
    </Routes>
  )
}

export default App
