import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ============ 枚举/标签 ============
export type ClaimStatus = 'pending_review' | 'reissued' | 'refunding' | 'refunded' | 'rejected'
export type ProcessAction = 'reissue' | 'refund' | 'reject'
export type Responsibility = 'logistics' | 'platform' | 'merchant' | 'merchant_rider_shared'
export type AppealStatus =
  | 'pending_appeal'
  | 'appealing'
  | 'upheld'
  | 'expired_confirmed'
  | 'overturned_logistics'
  | 'overturned_platform'
export type Verdict = 'uphold' | 'overturn_logistics' | 'overturn_platform'

// ============ 列表/详情类型（与后端 DTO 对齐，字段名见 docs-契约-批次3.md §5） ============
export interface ClaimItem {
  productName: string
  quantity: number
}

export interface AfterSaleListItem {
  ticketId: string
  ticketNo: string
  createdAt: string
  orderId: string
  orderNumber: string
  merchantId: string
  merchantName: string
  userPhone: string
  reason: string
  reasonLabel: string
  items: ClaimItem[]
  evidenceImages: string[]
  status: ClaimStatus
  statusLabel: string
  claimAmount: string | number
}

export interface AfterSalePageResponse {
  total: number
  page: number
  pageSize: number
  pendingReviewCount: number
  items: AfterSaleListItem[]
}

export interface OrderItemDetail {
  productId: string
  name: string
  spec: string | null
  quantity: number
  unitPrice: string | number
  subtotal: string | number
}

export interface TimelineNode {
  node: 'placed' | 'accepted' | 'ready' | 'picked_up' | 'delivered'
  label: string
  time: string | null
  reached: boolean
}

export interface AfterSaleDetail {
  ticket: AfterSaleListItem & {
    description?: string | null
    refundAmount?: string | number | null
    reissueOrderNumber?: string | null
    rejectReason?: string | null
    responsibility?: Responsibility | null
    action?: ProcessAction | null
    reviewedAt?: string | null
    claimDeadlineAt?: string | null
  }
  basicInfo: {
    deliveryAddress: string
    deliveryDistanceKm: string | number | null
    orderItems: OrderItemDetail[]
    totalAmount: string | number
    deliveryFee: string | number
    paymentAmount: string | number
  }
  timeline: TimelineNode[]
  ledger: {
    consumerPaid: string | number
    consumerGoodsPaid: string | number
    makingFee: string | number
    bomMaterialCost: string | number
    cups: number
    supplyServiceFee: string | number
    supplyMaterialPrice: string | number
    rigidTotalCost: string | number
    hqSubsidized: boolean
    hqSubsidyAmount: string | number
    actualDeliveryFee: string | number
  }
}

export interface ProcessAfterSaleResponse {
  ticketId: string
  status: ClaimStatus
  responsibility: Responsibility | null
  reissueOrderId: string | null
  reissueOrderNumber: string | null
  refundAmount: string | number | null
  penaltyId: string | null
  message: string
}

export interface AppealPenalty {
  penaltyId: string
  ticketId: string
  orderNumber: string
  merchantId: string
  merchantName: string
  responsibility: Responsibility
  penaltyType: 'reissue_deduction' | 'refund_deduction'
  makingFeeDeduction: string | number
  materialCost: string | number
  redeliveryFee: string | number
  expectedTotal: string | number
  appealStatus: AppealStatus
  appealStatusLabel: string
  appealedAt: string | null
  appealDeadlineAt: string | null
  createdAt: string
  verdict?: Verdict | null
  verdictNote?: string | null
  verdictBy?: string | null
  verdictAt?: string | null
  settledAt?: string | null
}

export interface AppealPageResponse {
  total: number
  page: number
  pageSize: number
  items: AppealPenalty[]
}

export interface AppealDetail {
  penalty: AppealPenalty
  complaint: {
    reason: string
    reasonLabel: string
    description: string | null
    claimItems: ClaimItem[]
    evidenceImages: string[]
  }
  appeal: {
    appealReason: string
    appealEvidenceImages: string[]
    appealedAt: string | null
  }
}

// ============ Query hooks ============

export interface AfterSaleListParams {
  status?: ClaimStatus | 'all'
  page?: number
  pageSize?: number
}

export function useAfterSales(params: AfterSaleListParams = {}) {
  return useQuery({
    queryKey: ['after-sales', 'review', params],
    queryFn: () =>
      request.get<AfterSalePageResponse>('/after-sales', {
        params: {
          status: params.status && params.status !== 'all' ? params.status : undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 20,
        },
      }),
  })
}

export function useAfterSaleDetail(ticketId: string | null) {
  return useQuery({
    queryKey: ['after-sales', 'detail', ticketId],
    queryFn: () => request.get<AfterSaleDetail>(`/after-sales/${ticketId}`),
    enabled: !!ticketId,
  })
}

export interface ProcessPayload {
  action: ProcessAction
  responsibility?: Responsibility | null
  rejectReason?: string
}

export function useProcessAfterSale() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ ticketId, payload }: { ticketId: string; payload: ProcessPayload }) =>
      request.post<ProcessAfterSaleResponse>(`/after-sales/${ticketId}/process`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['after-sales'] })
    },
  })
}

export interface AppealListParams {
  status?: AppealStatus | 'all'
  page?: number
  pageSize?: number
}

export function useAppeals(params: AppealListParams = {}) {
  return useQuery({
    queryKey: ['after-sales', 'appeals', params],
    queryFn: () =>
      request.get<AppealPageResponse>('/after-sales/appeals', {
        params: {
          status: params.status && params.status !== 'all' ? params.status : undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 20,
        },
      }),
  })
}

export function useAppealDetail(penaltyId: string | null) {
  return useQuery({
    queryKey: ['after-sales', 'appeal-detail', penaltyId],
    queryFn: () => request.get<AppealDetail>(`/after-sales/appeals/${penaltyId}`),
    enabled: !!penaltyId,
  })
}

export interface VerdictPayload {
  verdict: Verdict
  note?: string
}

export function useAppealVerdict() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ penaltyId, payload }: { penaltyId: string; payload: VerdictPayload }) =>
      request.post<AppealPenalty>(`/after-sales/appeals/${penaltyId}/verdict`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['after-sales'] })
    },
  })
}
