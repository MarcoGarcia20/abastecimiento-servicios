import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authService } from '@/services/authService'
import { getAuthToken, setAuthToken } from '@/services/apiClient'
import { canAccessModule } from '@/lib/permissions'
import type { AuthUser, LoginRequest, ModuleId, RegisterRequest } from '@/types/auth'

const USER_STORAGE_KEY = 'logistica360-user'

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  login: (payload: LoginRequest) => Promise<AuthUser>
  register: (payload: RegisterRequest) => Promise<AuthUser>
  updateSessionUser: (nextUser: AuthUser) => void
  logout: () => void
  canAccess: (moduleId: ModuleId) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

function writeStoredUser(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_STORAGE_KEY)
  } catch {
    // Ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setTokenState] = useState<string | null>(() => getAuthToken())
  const [user, setUser] = useState<AuthUser | null>(() => (getAuthToken() ? readStoredUser() : null))
  const [loading, setLoading] = useState<boolean>(() => Boolean(getAuthToken()))

  const clearSession = useCallback(() => {
    setAuthToken(null)
    writeStoredUser(null)
    setTokenState(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    let active = true
    const currentToken = getAuthToken()
    if (!currentToken) {
      setLoading(false)
      return
    }

    authService
      .me()
      .then((profile) => {
        if (!active) return
        setUser(profile)
        writeStoredUser(profile)
      })
      .catch(() => {
        if (!active) return
        clearSession()
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [clearSession])

  useEffect(() => {
    const onUnauthorized = () => {
      clearSession()
    }
    window.addEventListener('logistica360:unauthorized', onUnauthorized)
    return () => window.removeEventListener('logistica360:unauthorized', onUnauthorized)
  }, [clearSession])

  const login = useCallback(
    async (payload: LoginRequest) => {
      const res = await authService.login(payload)
      setAuthToken(res.token)
      writeStoredUser(res.usuario)
      setTokenState(res.token)
      setUser(res.usuario)
      queryClient.invalidateQueries()
      return res.usuario
    },
    [queryClient],
  )

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const res = await authService.register(payload)
      setAuthToken(res.token)
      writeStoredUser(res.usuario)
      setTokenState(res.token)
      setUser(res.usuario)
      queryClient.invalidateQueries()
      return res.usuario
    },
    [queryClient],
  )

  const updateSessionUser = useCallback((nextUser: AuthUser) => {
    writeStoredUser(nextUser)
    setUser(nextUser)
  }, [])

  const canAccess = useCallback(
    (moduleId: ModuleId) => canAccessModule(user, moduleId),
    [user],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      updateSessionUser,
      logout: clearSession,
      canAccess,
    }),
    [user, token, loading, login, register, updateSessionUser, clearSession, canAccess],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
