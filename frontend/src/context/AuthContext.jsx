import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI, setToken, clearToken } from '../api/client'

const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
    } else {
      localStorage.removeItem('user')
    }
  }, [user])

  async function login(username, password) {
    setLoading(true)
    setError(null)
    try {
      const data = await authAPI.login(username, password)
      setToken(data.token)
      setUser({ id: data.id, username: data.username, display_name: data.display_name, avatar_url: data.avatar_url })
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setLoading(false)
    }
  }

  async function register(username, password, display_name) {
    setLoading(true)
    setError(null)
    try {
      const data = await authAPI.register(username, password, display_name)
      setToken(data.token)
      setUser({ id: data.id, username: data.username, display_name: data.display_name, avatar_url: data.avatar_url })
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setLoading(false)
    }
  }

  function logout() {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout, setError }}>
      {children}
    </AuthContext.Provider>
  )
}
