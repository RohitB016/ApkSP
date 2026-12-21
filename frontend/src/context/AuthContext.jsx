
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import authService from '../services/authService'
import userService from '../services/userService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken')
    setUser(null)
  }, [])

  const updateUser = useCallback(async (profileData) => {
    const currentEmail = user?.email
    const updatedUser = await userService.updateProfile(profileData)

    if (updatedUser.email !== currentEmail) {
      logout()
      return updatedUser
    }

    setUser(updatedUser)
    return updatedUser
  }, [logout, user?.email])

  useEffect(() => {
    let active = true

    const verifySession = async () => {
      const token = localStorage.getItem('accessToken')

      if (!token) {
        setLoading(false)
        return
      }

      try {
        const currentUser = await authService.getCurrentUser()

        if (active) {
          setUser(currentUser)
        }
      } catch (error) {
        if (active && [401, 403].includes(error.response?.status)) {
          localStorage.removeItem('accessToken')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    verifySession()

    return () => {
      active = false
    }
  }, [])

  const login = async (credentials) => {
    const response = await authService.login(credentials)

    localStorage.setItem('accessToken', response.accessToken)

    try {
      const currentUser = await authService.getCurrentUser()
      setUser(currentUser)
      return currentUser
    } catch (error) {
      localStorage.removeItem('accessToken')
      setUser(null)
      throw error
    }
  }

  const register = async (userData) => {
    return await authService.register(userData)
  }

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    updateUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
