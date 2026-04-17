import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'
import type {
  SkuShareConfigListResponse,
  SkuShareConfigResponse,
  SetSkuShareRequest,
} from '@/types/api'

interface ProductItem {
  id: string
  name: string
  price: number
  isActive: boolean
}

export function useAllProducts() {
  return useQuery<ProductItem[]>({
    queryKey: ['supply', 'products'],
    queryFn: () => request.get('/supply/products'),
    staleTime: 60_000,
  })
}

const skuShareKeys = {
  all:  () => ['settings', 'sku-share'] as const,
  list: (keyword?: string) => [...skuShareKeys.all(), { keyword }] as const,
}

export function useSkuShareConfigs(keyword: string) {
  return useQuery<SkuShareConfigListResponse>({
    queryKey: skuShareKeys.list(keyword),
    queryFn: () =>
      request.get('/supply/sku-share-configs', {
        params: keyword ? { keyword } : undefined,
      }),
    staleTime: 30_000,
  })
}

export function useUpsertSkuShareConfig() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      productId,
      ...body
    }: { productId: string } & SetSkuShareRequest) =>
      request.put<SkuShareConfigResponse>(
        `/supply/sku-share-configs/${productId}`,
        body
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: skuShareKeys.all() }),
  })
}

export function useDeleteSkuShareConfig() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) =>
      request.delete(`/supply/sku-share-configs/${productId}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: skuShareKeys.all() }),
  })
}
