import { useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

interface MerchantRequestItem {
  materialId: string
  actualQty: number
}

interface CreateMerchantRequestPayload {
  storeId: string
  reason: string
  items: MerchantRequestItem[]
}

export function useCreateMerchantRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateMerchantRequestPayload) =>
      request.post('/supply/merchant-requests', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supply', 'merchant-requests'] })
    },
  })
}
