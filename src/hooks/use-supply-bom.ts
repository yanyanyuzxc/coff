import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

export interface BomItem {
  id: string
  materialId: string
  materialName: string
  unitUsage: string
  mainCategory: string
  subCategory: string
  materialCost: number
  usageQuantity: number
}

export interface BomDetail {
  productId: string
  productName: string
  totalCostPerCup: number
  items: BomItem[]
}

export function useProductBom(productId: string | null) {
  return useQuery({
    queryKey: ['supply', 'bom', productId],
    queryFn: () => request.get<BomDetail>(`/supply/products/${productId}/bom`),
    enabled: !!productId,
  })
}

export function useAddBomItems(productId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (items: { materialId: string; usageQuantity: number }[]) =>
      request.post(`/supply/products/${productId}/bom/items`, { items }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'bom', productId] })
      queryClient.invalidateQueries({ queryKey: ['supply', 'products'] })
    },
  })
}

export function useUpdateBomItem(productId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, usageQuantity }: { itemId: string; usageQuantity: number }) =>
      request.put(`/supply/products/${productId}/bom/items/${itemId}`, { usageQuantity }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['supply', 'bom', productId] }),
  })
}

export function useDeleteBomItem(productId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) =>
      request.delete(`/supply/products/${productId}/bom/items/${itemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'bom', productId] })
      queryClient.invalidateQueries({ queryKey: ['supply', 'products'] })
    },
  })
}
