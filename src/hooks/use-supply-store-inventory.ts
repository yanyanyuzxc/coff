import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'
import { triggerBlobDownload } from '@/lib/utils'

// ── Threshold Overview ────────────────────────────────────────────────────────

export interface ThresholdOverviewItem {
  materialId: string
  materialName: string
  restockPct: number
  shutdownPct: number
  fullCapacity?: number | null
  unitUsage: string
  mpu?: number | null
  unitPurchase: string
}

export function useThresholdOverview() {
  return useQuery({
    queryKey: ['supply', 'materials', 'threshold-overview'],
    queryFn: () => request.get<ThresholdOverviewItem[] | { items: ThresholdOverviewItem[] }>('/supply/materials/threshold-overview'),
    select: (data) => Array.isArray(data) ? data : (data?.items ?? []),
  })
}

// ── Replenishment Policies ────────────────────────────────────────────────────

export interface ReplenishmentPolicy {
  materialId: string
  materialName: string
  storeId: string
  fullCapacity: number
  mpu: number
  restockPct: number
  shutdownPct: number
  dailyAvg: number
}

export function useReplenishmentPolicies() {
  return useQuery({
    queryKey: ['supply', 'replenishment-policies'],
    queryFn: () =>
      request.get<{ items: ReplenishmentPolicy[] }>('/supply/replenishment-policies'),
    select: (data) => data.items ?? [],
  })
}

export function useBatchApplyPolicy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      materialId: string
      storeIds: string[]
      restockPct?: number
      shutdownPct?: number
    }) => request.post('/supply/replenishment-policies/batch-apply', payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'replenishment-policies'] }),
  })
}

// ── Auto Mode ─────────────────────────────────────────────────────────────────

export function useAutoMode() {
  return useQuery({
    queryKey: ['supply', 'replenishment', 'auto-mode'],
    queryFn: () => request.get<{ autoModeEnabled: boolean }>('/supply/replenishment/auto-mode'),
    select: (data) => data.autoModeEnabled,
  })
}

export function useSetAutoMode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) =>
      request.patch('/supply/replenishment/auto-mode', { enabled }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'replenishment', 'auto-mode'] }),
  })
}

// ── Merchant Requests ─────────────────────────────────────────────────────────

export interface MerchantRequestItem {
  materialId: string
  materialName: string
  requestQty: number
  theoreticalQty: number
  approvedQty: number
  stockpileSuspicion: boolean
  unitPurchase: string
  unitUsage: string
}

export interface MerchantRequest {
  id: string
  storeId: string
  storeName: string
  reason: string
  status: string
  materialCount?: number
  logisticsNo?: string | null
  createdAt?: string
  items?: MerchantRequestItem[]
}

export function useMerchantRequests() {
  return useQuery({
    queryKey: ['supply', 'merchant-requests'],
    queryFn: () => request.get<{ items: MerchantRequest[] }>('/supply/merchant-requests'),
    select: (data) => data.items ?? [],
  })
}

export function useMerchantRequestDetail(requestId: string | null) {
  return useQuery({
    queryKey: ['supply', 'merchant-requests', requestId],
    queryFn: () => request.get<MerchantRequest>(`/supply/merchant-requests/${requestId}`),
    enabled: !!requestId,
  })
}

export function useApproveMerchantRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      requestId,
      items,
    }: {
      requestId: string
      items: { materialId: string; approvedQty: number }[]
    }) => request.post(`/supply/merchant-requests/${requestId}/approve`, { items }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'merchant-requests'] }),
  })
}

export function useRejectMerchantRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason?: string }) =>
      request.post(`/supply/merchant-requests/${requestId}/reject`, { reason }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'merchant-requests'] }),
  })
}

export function useShipMerchantRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, deadlineAt }: { requestId: string; deadlineAt?: string }) =>
      request.post(`/supply/merchant-requests/${requestId}/ship`, deadlineAt ? { deadlineAt } : undefined),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'merchant-requests'] }),
  })
}

export function useReceiveMerchantRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: string) =>
      request.post(`/supply/merchant-requests/${requestId}/receive`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'merchant-requests'] }),
  })
}

export function useExportMerchantRequests() {
  return useMutation({
    mutationFn: async () => {
      const blob = await request.get<Blob>('/supply/merchant-requests/export', { responseType: 'blob' })
      triggerBlobDownload(blob, `商家要货_${new Date().toISOString().slice(0, 10)}.xlsx`)
    },
  })
}

// ── Store Stocktake ───────────────────────────────────────────────────────────

export interface StocktakeItem {
  materialId: string
  materialName: string
  unitUsage: string
  theoreticalQty: number
  industryLossRate: number
  allowedLoss: number
  actualQty: number
  // 单行盘点记录 ID；由后端在确认后写入，未确认行可能为 null
  stocktakeId?: string | null
}

export interface StocktakeData {
  storeId: string
  storeName: string
  items: StocktakeItem[]
}

export function useStoreStocktake(storeId: string | null) {
  return useQuery({
    queryKey: ['supply', 'stocktake', storeId],
    queryFn: () =>
      request.get<StocktakeData>(`/supply/stores/${storeId}/stocktake`),
    enabled: !!storeId,
    select: (data) => data.items ?? [],
  })
}

export function useConfirmStocktake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      storeId,
      items,
    }: {
      storeId: string
      items: { materialId: string; actualQty: number }[]
    }) =>
      request.post(`/supply/stores/${storeId}/stocktake/confirm`, { items }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['supply', 'stocktake', variables.storeId],
      })
      queryClient.invalidateQueries({ queryKey: ['supply', 'store-inventory-snapshot'] })
    },
  })
}

export function useExportStocktake() {
  return useMutation({
    mutationFn: async (storeId: string) => {
      const blob = await request.get<Blob>(
        `/supply/stores/${storeId}/stocktake/export`,
        { responseType: 'blob' }
      )
      triggerBlobDownload(blob, `盘点_${storeId}_${new Date().toISOString().slice(0, 10)}.xlsx`)
    },
  })
}
