import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── 类型定义 ───────────────────────────────────────────────

/** 升级单处置动作 */
export type EscalationAction = 'REFUND' | 'DISMISS' | 'REDISPATCH' | 'ISSUE_COUPON'

/** 待处置升级单列表项（GET /orders/escalations，snake_case @JsonProperty） */
export interface EscalatedOrder {
  order_id: string
  order_no: string
  store_name: string
  customer_name: string
  customer_phone: string
  status: string
  /** DRIVER_CANCEL_EXCEED / DISPATCH_TIMEOUT / UU_DISPATCH_FAILED */
  escalation_reason: string
  escalated_at: string
  /** 实付金额 */
  paid_amount: number
  reassign_count: number | null
}

/** 处置请求体（camelCase，无 @JsonProperty） */
export interface ResolveEscalationPayload {
  action: EscalationAction
  /** 处置备注，最长 200 字，选填 */
  note?: string
  /** 仅 action=ISSUE_COUPON 时必填 */
  couponTemplateId?: string
}

/** 处置响应体（snake_case @JsonProperty） */
export interface ResolveEscalationResult {
  order_id: string
  order_status: string
  resolution: string
  /** ISSUE_COUPON 时为新发放 user_coupon 的 coupon_id；其它动作为 null */
  issued_coupon_id: string | null
  resolved_at: string
  message: string
}

// ─── 待处置升级单列表 ────────────────────────────────────────

export function useEscalations() {
  return useQuery<EscalatedOrder[]>({
    queryKey: ['escalations'],
    queryFn: () => request.get('/orders/escalations'),
  })
}

// ─── 升级单处置 ──────────────────────────────────────────────

export function useResolveEscalation() {
  const queryClient = useQueryClient()
  return useMutation<
    ResolveEscalationResult,
    Error,
    { orderId: string; payload: ResolveEscalationPayload }
  >({
    mutationFn: ({ orderId, payload }) =>
      request.post(`/orders/${orderId}/escalation/resolve`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['escalations'] })
      // 处置后订单状态可能变化（REFUND→refunding），刷新订单中心
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}
