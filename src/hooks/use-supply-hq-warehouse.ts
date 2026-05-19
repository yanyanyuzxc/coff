import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request, { ERROR_CODES, isApiError } from '@/lib/request'

// 并发冲突自动重试一次的包装器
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

// ── HQ Inventory ─────────────────────────────────────────────────────────────

export interface HqInventoryItem {
  id: string
  materialId: string
  materialName: string
  unitUsage: string
  currentQty: number
  pendingShipmentQty: number
  weightedAvgPrice: number
}

export function useHqInventory() {
  return useQuery({
    queryKey: ['supply', 'hq-inventory'],
    queryFn: () => request.get<HqInventoryItem[]>('/supply/hq-inventory'),
  })
}

export function useAdjustHqInventory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ inventoryId, actualQty, reason }: { inventoryId: string; actualQty: number; reason: string }) =>
      withConcurrencyRetry(() =>
        request.post(`/supply/hq-inventory/${inventoryId}/adjust`, { actualQty, reason })
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'hq-inventory'] }),
  })
}

// ── HQ Inbounds ──────────────────────────────────────────────────────────────

export interface HqInboundRecord {
  id: string
  materialId: string
  materialName: string
  supplier: string
  purchaseQty: number
  unitPurchase: string
  unitPrice: number
  totalCost: number
  batchNo: string | null
  productionDate: string | null
  expiryDate: string | null
  createdAt: string
}

export function useHqInbounds() {
  return useQuery({
    queryKey: ['supply', 'hq-inbounds'],
    queryFn: () => request.get<HqInboundRecord[]>('/supply/hq-inbounds'),
  })
}

export function useCreateHqInbound() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      materialId: string
      supplier: string
      purchaseQty: number
      unitPrice: number
      batchNo?: string | null
      productionDate?: string | null
      expiryDate?: string | null
    }) => request.post('/supply/hq-inbounds', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'hq-inbounds'] })
      queryClient.invalidateQueries({ queryKey: ['supply', 'hq-inventory'] })
    },
  })
}

// ── HQ Outbounds ─────────────────────────────────────────────────────────────

export interface HqOutboundItem {
  id: string
  materialId: string
  materialName: string
  unitUsage: string
  quantity: number
}

export interface HqOutbound {
  id: string
  storeId: string
  storeName: string
  status: string
  logisticsNo: string | null
  notes: string | null
  shippedAt: string | null
  createdAt: string
  items: HqOutboundItem[]
}

export interface DeliveryNoteItem {
  seq: number
  materialName: string
  quantity: number
  unit: string
}

export interface DeliveryNote {
  logisticsNo: string
  storeName: string
  storeAddress: string
  shippedAt: string | null
  items: DeliveryNoteItem[]
}

export function useHqOutbounds() {
  return useQuery({
    queryKey: ['supply', 'hq-outbounds'],
    queryFn: () => request.get<HqOutbound[]>('/supply/hq-outbounds'),
  })
}

export function useShipHqOutbound() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ outboundId, notes, deadlineAt }: { outboundId: string; notes?: string; deadlineAt?: string }) =>
      request.post(`/supply/hq-outbounds/${outboundId}/ship`, { notes, deadlineAt }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'hq-outbounds'] }),
  })
}

export function useFetchDeliveryNote() {
  return useMutation({
    mutationFn: (outboundId: string) =>
      request.get<DeliveryNote>(`/supply/hq-outbounds/${outboundId}/delivery-note`),
  })
}

// ── Direct Supply Ledger ──────────────────────────────────────────────────────

export interface DirectSupplyRecord {
  id: string
  instructionDate: string
  supplier: string
  storeId: string
  storeName: string
  materialId: string
  materialName: string
  orderQty: number
  unitPurchase: string
  status: string
}

export function useDirectSupplyLedger() {
  return useQuery({
    queryKey: ['supply', 'direct-supply-ledger'],
    queryFn: () => request.get<DirectSupplyRecord[]>('/supply/direct-supply-ledger'),
  })
}
