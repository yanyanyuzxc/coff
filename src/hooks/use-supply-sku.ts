import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

export interface Product {
  id: string
  name: string
  price: number | null
  isActive: boolean
  imageUrl: string | null
  bomConfigured: boolean
  categoryId?: string | null
  categoryName?: string | null
  descZh?: string | null
  descEn?: string | null
  tagZh?: string | null
  tagEn?: string | null
  specZh?: string | null
  specEn?: string | null
}

export interface Material {
  id: string
  name: string
  mainCategory: string
  subCategory: string
  category: string
  unitPurchase: string
  unitUsage: string
  conversionRate: number | null
  supplyMode: string
  cost: number | null
  minPackageUnit?: number
  fullCapacity?: number
  iconUrl?: string | null
  usagePerCup?: number
  defaultRestockPct?: number | null
  defaultShutdownPct?: number | null
  supplier?: string | null
}

interface CreateProductPayload {
  name: string
  price: number
  isActive: boolean
  imageUrl?: string | null
  categoryId?: string | null
  descZh?: string | null
  descEn?: string | null
  tagZh?: string | null
  tagEn?: string | null
  specZh?: string | null
  specEn?: string | null
}

interface CreateMaterialPayload {
  name: string
  mainCategory: string
  subCategory: string
  category: string
  unitPurchase: string
  unitUsage: string
  conversionRate: number
  supplyMode: string
  purchasePrice?: number
  minPackageUnit?: number
  fullCapacity?: number
  iconUrl?: string | null
  usagePerCup?: number
  defaultRestockPct?: number
  defaultShutdownPct?: number
  supplier?: string
}

// ── Products ─────────────────────────────────────────────────────────────────

export function useProducts() {
  return useQuery({
    queryKey: ['supply', 'products'],
    queryFn: () => request.get<Product[]>('/supply/products'),
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateProductPayload) => request.post('/supply/products', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'products'] }),
  })
}

export function useUpdateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<CreateProductPayload>) =>
      request.put(`/supply/products/${id}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'products'] }),
  })
}

// ── Materials ─────────────────────────────────────────────────────────────────

export function useMaterials() {
  return useQuery({
    queryKey: ['supply', 'materials'],
    queryFn: () => request.get<Material[]>('/supply/materials'),
  })
}

export function useCreateMaterial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateMaterialPayload) => request.post('/supply/materials', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'materials'] }),
  })
}

export function useUpdateMaterial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<CreateMaterialPayload>) =>
      request.put(`/supply/materials/${id}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'materials'] }),
  })
}

export function useDeleteMaterial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => request.delete(`/supply/materials/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'materials'] }),
  })
}
