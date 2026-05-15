import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── 类型 ───────────────────────────────────────────────────────────

export interface PrinterBinding {
  bound: boolean
  sn: string | null
  /** 商鹏 /printer/info 的原始 JSON 字符串；未在线/失败时为 null */
  remoteInfo: string | null
}

export interface PrinterRemoteInfo {
  /** 商鹏在线状态：1=在线，0=离线 */
  online?: number | boolean
  /** 打印机型号编码（如 "48"） */
  model?: string
  /** 型号名称（如 "SP-T6-WH Plus"） */
  model_name?: string
  sn?: string
  name?: string
  status?: number
  errorcode?: number
  [key: string]: unknown
}

export interface BindPrinterPayload {
  sn: string
  pkey: string
  name?: string
}

export interface TestPrintResponse {
  /** 商鹏 /printer/print 原始返回（JSON 字符串） */
  response: string
}

export interface ShangpengResponse {
  /** 商鹏 /printer/print 返回字段，0 表示成功 */
  errorcode?: number
  /** 部分接口（如 /printer/info）返回 code */
  code?: number
  msg?: string
  id?: string
  create_time?: string
  data?: unknown
}

// ─── 工具函数 ────────────────────────────────────────────────────────

export function parseRemoteInfo(raw: string | null): PrinterRemoteInfo | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    // 商鹏远端格式：{ code, data: { online, model, ... } }
    if (parsed && typeof parsed === 'object') {
      if (parsed.data && typeof parsed.data === 'object') return parsed.data
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function parseShangpengResponse(raw: string | undefined): ShangpengResponse | null {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// ─── 查询绑定状态 ────────────────────────────────────────────────────

export function usePrinterBinding(storeId: string | undefined) {
  return useQuery({
    queryKey: ['stores', storeId, 'printer'],
    queryFn: () => request.get<PrinterBinding>(`/stores/${storeId}/printer`),
    enabled: !!storeId,
  })
}

// ─── 绑定 / 换绑 ─────────────────────────────────────────────────────

export function useBindPrinter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ storeId, payload }: { storeId: string; payload: BindPrinterPayload }) =>
      request.put<PrinterBinding>(`/stores/${storeId}/printer`, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['stores', variables.storeId, 'printer'] })
    },
  })
}

// ─── 解绑 ────────────────────────────────────────────────────────────

export function useUnbindPrinter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (storeId: string) => request.delete<null>(`/stores/${storeId}/printer`),
    onSuccess: (_data, storeId) => {
      queryClient.invalidateQueries({ queryKey: ['stores', storeId, 'printer'] })
    },
  })
}

// ─── 测试打印 ────────────────────────────────────────────────────────

export function useTestPrint() {
  return useMutation({
    mutationFn: ({ storeId, content }: { storeId: string; content?: string }) =>
      request.post<TestPrintResponse>(
        `/stores/${storeId}/printer/test-print`,
        content ? { content } : {},
      ),
  })
}
