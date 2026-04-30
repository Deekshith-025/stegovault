// FILE: frontend/src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('stego_token'))
  const [loading, setLoading] = useState(true)

  // On mount, validate token
  useEffect(() => {
    if (token) {
      authAPI.me(token)
        .then(u => setUser(u))
        .catch(() => { localStorage.removeItem('stego_token'); setToken(null) })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (username, password) => {
    const data = await authAPI.login(username, password)
    localStorage.setItem('stego_token', data.access_token)
    setToken(data.access_token)
    setUser(data.user)
    return data
  }

  const register = async (username, email, password) => {
    return authAPI.register(username, email, password)
  }

  const logout = () => {
    localStorage.removeItem('stego_token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
