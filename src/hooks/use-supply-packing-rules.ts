import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

export interface PackingRule {
  id: string
  materialId: string
  materialName: string
  capacity: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export interface CreatePackingRulePayload {
  materialId: string
  capacity: number
}

export interface UpdatePackingRulePayload {
  id: string
  enabled?: boolean
}

const QK = ['supply', 'packing-rules'] as const

export function usePackingRules() {
  return useQuery<PackingRule[]>({
    queryKey: QK,
    queryFn: () => request.get('/packaging-rules'),
  })
}

export function useCreatePackingRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePackingRulePayload) =>
      request.post('/packaging-rules', payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  })
}

export function useUpdatePackingRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: UpdatePackingRulePayload) =>
      request.put(`/packaging-rules/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  })
}

export function useDeletePackingRule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => request.delete(`/packaging-rules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  })
}
