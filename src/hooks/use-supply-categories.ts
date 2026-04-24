import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

export interface Category {
  id: string
  nameZh: string
  nameEn?: string | null
  sortOrder: number
}

interface CategoryPayload {
  nameZh: string
  nameEn?: string | null
  sortOrder: number
}

export function useCategories() {
  return useQuery({
    queryKey: ['supply', 'categories'],
    queryFn: () => request.get<Category[]>('/supply/categories'),
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CategoryPayload) => request.post('/supply/categories', data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'categories'] }),
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & Partial<CategoryPayload>) =>
      request.put(`/supply/categories/${id}`, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'categories'] }),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => request.delete(`/supply/categories/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['supply', 'categories'] }),
  })
}
