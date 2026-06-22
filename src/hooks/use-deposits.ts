import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── 保证金台账类型（对齐 command-center DepositResponse / DepositTxnResponse）──

/** 保证金台账状态。 */
export type DepositStatus = 'SUFFICIENT' | 'INSUFFICIENT' | 'REFUNDED'

/** 保证金流水类型。 */
export type DepositTxnType = 'PAY' | 'DEDUCT' | 'REFILL' | 'REFUND'

export interface DepositResponse {
  merchantId: string
  /** 当前余额（元）。 */
  balance: number
  /** 应缴额度（元）。 */
  requiredAmount: number
  /** 补缴提醒阈值（元）。 */
  lowThreshold: number
  status: DepositStatus
  /** 是否低于补缴阈值。 */
  needRefill: boolean
  /** 距应缴额度的差额（max(requiredAmount - balance, 0)，元）。 */
  shortfall: number
  updatedAt: string | null
}

export interface DepositTxnResponse {
  id: number
  merchantId: string
  type: DepositTxnType
  /** 金额（元，正入负出）。 */
  amount: number
  relatedPenaltyId: string | null
  wxTransactionId: string | null
  remark: string | null
  createdAt: string | null
}

export interface PagedDepositTxn {
  total: number
  page: number
  pageSize: number
  items: DepositTxnResponse[]
}

export interface DeductDepositPayload {
  /** 扣减金额（元，>0）。 */
  amount: number
  /** 关联客诉扣款单 after_sale_penalty.id（可空）。 */
  relatedPenaltyId?: string
  /** 扣减原因（含定责说明）。 */
  remark?: string
}

const depositKeys = {
  detail: (merchantId: string) => ['deposits', merchantId] as const,
  txns: (merchantId: string, type: string | undefined, page: number) =>
    ['deposits', merchantId, 'txns', { type: type ?? null, page }] as const,
}

// ─── 台账查询 ────────────────────────────────────────────────────────────────

export function useDeposit(merchantId: string | undefined) {
  return useQuery<DepositResponse>({
    queryKey: depositKeys.detail(merchantId ?? ''),
    queryFn: () => request.get(`/deposits/${merchantId}`),
    enabled: !!merchantId,
    staleTime: 15_000,
  })
}

// ─── 流水查询（可按 type 过滤）────────────────────────────────────────────────

export function useDepositTxns(
  merchantId: string | undefined,
  type: string | undefined,
  page: number,
  pageSize = 20,
) {
  return useQuery<PagedDepositTxn>({
    queryKey: depositKeys.txns(merchantId ?? '', type, page),
    queryFn: () =>
      request.get(`/deposits/${merchantId}/txns`, {
        params: { type: type || undefined, page, pageSize },
      }),
    enabled: !!merchantId,
    staleTime: 15_000,
  })
}

// ─── 商家责任赔偿扣减（纯记账）──────────────────────────────────────────────

export function useDeductDeposit(merchantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: DeductDepositPayload) =>
      request.post<DepositResponse>(`/deposits/${merchantId}/deduct`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deposits', merchantId] })
    },
  })
}

// ─── 退店退还保证金 ──────────────────────────────────────────────────────────

export function useRefundDeposit(merchantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (remark?: string) =>
      request.post<DepositResponse>(`/deposits/${merchantId}/refund`, { remark }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deposits', merchantId] })
    },
  })
}
