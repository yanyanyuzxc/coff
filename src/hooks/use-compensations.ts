import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

export type CompensationStatus = 'pending' | 'settled' | 'waived'
export type CompensationReason = 'stocktake_loss' | 'damaged' | 'other'

export interface Compensation {
  id: string
  stocktakeId: string
  merchantId: string
  materialId: string
  materialName?: string
  compensationAmount: string
  status: CompensationStatus
  reason: CompensationReason | string
  remark?: string | null
  operatorId?: string | null
  settlementId?: string | null
  settledAt?: string | null
  createdAt: string
}

export interface CompensationListParams {
  merchantId?: string
  status?: CompensationStatus
  settlementId?: string
  page?: number
  size?: number
}

interface CompensationListResponse {
  items: Compensation[]
  total: number
  page: number
  size: number
}

export function useCompensations(params: CompensationListParams = {}) {
  return useQuery({
    queryKey: ['supply', 'compensations', params],
    queryFn: () =>
      request.get<CompensationListResponse>('/supply/compensations', {
        params: {
          merchantId: params.merchantId || undefined,
          status: params.status || undefined,
          settlementId: params.settlementId || undefined,
          page: params.page ?? 1,
          size: params.size ?? 20,
        },
      }),
  })
}

export interface CreateCompensationPayload {
  stocktakeId: string
  amount: string
  reason: CompensationReason | string
  remark?: string
}

export function useCreateCompensation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ stocktakeId, amount, reason, remark }: CreateCompensationPayload) =>
      request.post<Compensation>(
        `/supply/stocktake/${stocktakeId}/compensate`,
        { amount, reason, remark },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'compensations'] })
      queryClient.invalidateQueries({ queryKey: ['supply', 'stocktake'] })
    },
  })
}

export function useWaiveCompensation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      request.patch<Compensation>(`/supply/compensations/${id}/waive`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'compensations'] })
    },
  })
}
