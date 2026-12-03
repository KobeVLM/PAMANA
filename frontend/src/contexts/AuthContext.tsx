import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '@/lib/api'
import type { User, AuthContextType, DifficultyPreference } from '@/types'

const AuthContext = createContext<AuthContextType | null>(null)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Hydrate from session storage on mount
  useEffect(() => {
    try {
      const storedToken = sessionStorage.getItem('pamana_token')
      const storedUser = sessionStorage.getItem('pamana_user')
      if (storedToken && storedUser && storedUser !== 'undefined' && storedUser !== '{}') {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      } else if (storedUser === 'undefined' || storedUser === '{}') {
        sessionStorage.removeItem('pamana_token')
        sessionStorage.removeItem('pamana_user')
      }
    } catch {
      sessionStorage.removeItem('pamana_token')
      sessionStorage.removeItem('pamana_user')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password })
    const { token: jwt, user: userData } = response.data
    sessionStorage.setItem('pamana_token', jwt)
    sessionStorage.setItem('pamana_user', JSON.stringify(userData))
    setToken(jwt)
    setUser(userData)
  }, [])

  const register = useCallback(async (
    name: string,
    email: string,
    password: string,
    role: 'LEARNER' | 'PARENT'
  ) => {
    await api.post('/auth/register', { name, email, password, role })
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem('pamana_token')
    sessionStorage.removeItem('pamana_user')
    setToken(null)
    setUser(null)
  }, [])

  const updatePreferredDifficulty = useCallback(async (preferredDifficulty: DifficultyPreference) => {
    const response = await api.put<User>('/preferences/difficulty', { preferredDifficulty })
    sessionStorage.setItem('pamana_user', JSON.stringify(response.data))
    setUser(response.data)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, updatePreferredDifficulty }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
