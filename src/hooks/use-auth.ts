import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import request from '@/lib/request'

// ---- 类型 ----

export interface AdminInfo {
  id: string
  username: string
  nickname: string
}

export interface AdminLoginResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
  admin: AdminInfo
}

export interface AdminTokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

// ---- Token 存取工具 ----

const ACCESS_TOKEN_KEY = 'accessToken'
const REFRESH_TOKEN_KEY = 'refreshToken'
const ADMIN_INFO_KEY = 'adminInfo'

export const authStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getAdminInfo: (): AdminInfo | null => {
    const raw = localStorage.getItem(ADMIN_INFO_KEY)
    return raw ? JSON.parse(raw) : null
  },
  save: (data: AdminLoginResponse | AdminTokenPair, admin?: AdminInfo) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
    if ('admin' in data) {
      localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(data.admin))
    } else if (admin) {
      localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(admin))
    }
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(ADMIN_INFO_KEY)
  },
  isLoggedIn: () => !!localStorage.getItem(ACCESS_TOKEN_KEY),
}

// ---- Hooks ----

export function useLogin() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (data: { username: string; password: string }) =>
      request.post<AdminLoginResponse>('/auth/login', data),
    onSuccess: (data) => {
      authStorage.save(data)
      navigate('/dashboard')
    },
  })
}

export function useLogout() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => request.post('/auth/logout'),
    onSettled: () => {
      // 无论后端是否成功，本地都清除
      authStorage.clear()
      navigate('/login')
    },
  })
}

export function refreshTokens(): Promise<AdminTokenPair> {
  const refreshToken = authStorage.getRefreshToken()
  return request.post<AdminTokenPair>('/auth/refresh', { refreshToken })
}
