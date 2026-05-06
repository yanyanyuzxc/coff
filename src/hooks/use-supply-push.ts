import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'
import { triggerBlobDownload } from '@/lib/utils'

export interface ReplenishmentMaterial {
  materialId: string
  materialName: string
  unitUsage: string
  unitPurchase: string
  currentQty: number
  fullCapacity: number
  gap: number
  suggestedQty: number
  merchantAddQty: number
  finalQty: number
}

export interface ReplenishmentStore {
  storeId: string
  storeName: string
  storeAddress: string
  storePhone: string
  urgent: boolean
  materials: ReplenishmentMaterial[]
}

export interface ReplenishmentSummary {
  pendingStoreCount: number
  totalMaterialItems: number
  estimatedDeliveryDate: string
}

export interface ReplenishmentSuggestionsResponse {
  summary: ReplenishmentSummary
  stores: ReplenishmentStore[]
}

export function useReplenishmentSuggestions() {
  return useQuery({
    queryKey: ['supply', 'replenishment-suggestions'],
    queryFn: () => request.get<ReplenishmentSuggestionsResponse>('/supply/replenishment-suggestions'),
  })
}

export function useReplenishmentExport() {
  return useMutation({
    mutationFn: async () => {
      const blob = await request.get<Blob>('/supply/replenishment/export', { responseType: 'blob' })
      triggerBlobDownload(blob, `配送清单_${new Date().toISOString().slice(0, 16).replace(/[-T:]/g, '')}.xlsx`)
    },
  })
}

interface DispatchPayload {
  stores: Array<{
    storeId: string
    deadlineAt?: string
    materials: Array<{ materialId: string; finalQty: number }>
  }>
}

export function useDispatchReplenishment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: DispatchPayload) =>
      request.post('/supply/replenishment/dispatch', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'replenishment-suggestions'] })
    },
  })
}
