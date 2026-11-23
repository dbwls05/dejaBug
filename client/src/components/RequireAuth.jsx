// 로그인해야만 볼 수 있는 화면을 감싸는 컴포넌트. 로그인 안 했으면 로그인 화면으로 보낸다.
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RequireAuth({ children }) {
  const { token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return children
}
