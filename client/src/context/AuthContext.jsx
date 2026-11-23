// 로그인 상태(토큰, 닉네임)를 앱 전체에서 공유하는 파일.
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [nickname, setNickname] = useState(localStorage.getItem('nickname'))

  function saveLogin(data) {
    localStorage.setItem('token', data.token)
    localStorage.setItem('nickname', data.nickname)
    setToken(data.token)
    setNickname(data.nickname)
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('nickname')
    setToken(null)
    setNickname(null)
  }

  return (
    <AuthContext.Provider value={{ token, nickname, saveLogin, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
