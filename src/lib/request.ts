import axios, { AxiosRequestConfig } from 'axios'
import { authStorage, refreshTokens } from '@/hooks/use-auth'

// 业务错误码常量（后端约定）
export const ERROR_CODES = {
  HQ_INVENTORY_INSUFFICIENT: 11001,
  CONCURRENT_CONFLICT: 11002,
  CATEGORY_HAS_PRODUCTS: 12001,
  PRODUCT_BOM_REQUIRED: 4002,
  JOIN_APPLICATION_INVALID_STATE: 9005,
  CONTRACT_NOT_SIGNABLE: 9103,
  CONTRACT_NOT_ALL_SIGNED: 9106,
} as const

export class ApiError extends Error {
  readonly code: number
  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError
}

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
})

// 请求拦截：注入 Bearer Token
request.interceptors.request.use((config) => {
  const token = authStorage.getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 正在刷新时，把后续请求挂起，刷新完统一重放
let isRefreshing = false
let pendingQueue: Array<(token: string) => void> = []

function processQueue(token: string) {
  pendingQueue.forEach((resolve) => resolve(token))
  pendingQueue = []
}

// 响应拦截：解包 ApiResponse<T>，401 时自动刷新 token
request.interceptors.response.use(
  (response) => {
    const payload = response.data
    // Blob 响应（文件下载），直接返回，不走 ApiResponse 解包
    if (response.config.responseType === 'blob') {
      return payload
    }
    // 后端用 HTTP 200 + body.code >= 400 表示业务错误时，主动抛出
    if (typeof payload?.code === 'number' && payload.code >= 400) {
      return Promise.reject(new ApiError(payload.code, payload.message ?? '请求失败'))
    }
    return payload?.data
  },
  async (error) => {
    const originalRequest: AxiosRequestConfig & { _retry?: boolean } = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = authStorage.getRefreshToken()

      // 没有 refreshToken，直接去登录页
      if (!refreshToken) {
        authStorage.clear()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (isRefreshing) {
        // 刷新进行中，挂起等待新 token
        return new Promise((resolve) => {
          pendingQueue.push((token) => {
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${token}`,
            }
            resolve(request(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const data = await refreshTokens()
        authStorage.save(data)
        processQueue(data.accessToken)
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${data.accessToken}`,
        }
        return request(originalRequest)
      } catch {
        // refresh 也失败，清除登录态跳转
        authStorage.clear()
        pendingQueue = []
        window.location.href = '/login'
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default request
