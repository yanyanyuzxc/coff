import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request, { ERROR_CODES, isApiError } from '@/lib/request'

async function withConcurrencyRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    if (isApiError(err) && err.code === ERROR_CODES.CONCURRENT_CONFLICT) {
      return await fn()
    }
    throw err
  }
}

export interface InventoryAdjustmentLog {
  id: string
  storeId: string
  storeName: string
  materialId: string
  materialName: string
  previousQty: number
  newQty: number
  diff: number
  reason: string
  createdAt: string
}

export interface MaterialSnapshot {
  materialId: string
  materialName: string
  unitUsage: string
  currentQuantity: number
  fullCapacity: number
  currentPct: number
  restockPct: number
  shutdownPct: number
}

export function useInventoryAdjustments() {
  return useQuery({
    queryKey: ['supply', 'inventory-adjustments'],
    queryFn: () =>
      request.get<{ items: InventoryAdjustmentLog[] }>('/supply/inventory-adjustments'),
    select: (data) => data.items,
  })
}

export function useStoreInventorySnapshot(storeId: string | null) {
  return useQuery({
    queryKey: ['supply', 'store-inventory-snapshot', storeId],
    queryFn: () =>
      request.get<{ storeId: string; storeName: string; materials: MaterialSnapshot[] }>(
        `/supply/stores/${storeId}/inventory/snapshot`
      ),
    enabled: !!storeId,
    select: (data) => data.materials,
  })
}

export function useCreateInventoryAdjustment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      storeId: string
      materialId: string
      actualQty: number
      reason: string
      forceConfirm?: boolean
    }) => withConcurrencyRetry(() => request.post('/supply/inventory-adjustments', payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'inventory-adjustments'] })
      queryClient.invalidateQueries({ queryKey: ['supply', 'store-inventory-snapshot'] })
    },
  })
}
