import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import request from '@/lib/request'

export interface OrderItemDto {
  name: string
  qty: number
}

export interface OrderResponse {
  order_no: string
  status: string
  store_id: string
  store_name: string
  user_id: string
  customer_name: string
  customer_phone: string
  total_amount: number
  coupon_id: string
  coupon_name: string
  coupon_discount: number
  kaka_bean_discount: number
  kaka_bean_count: number
  paid_amount: number
  payment_method: string
  bean_reward: number
  notes: string
  created_at: string
  updated_at: string
  items: OrderItemDto[]
  reassign_count: number | null
  original_merchant_id: string | null
  original_merchant_name: string | null
}

export interface OrderListResponse {
  total: number
  page: number
  pageSize: number
  items: OrderResponse[]
}

export interface OrderSummaryResponse {
  order_count: number
  total_amount_sum: number
  coupon_discount_sum: number
  kaka_bean_discount_sum: number
  paid_amount_sum: number
  bean_reward_sum: number
}

interface OrderFilters {
  storeId?: string | null
  startDate?: Date
  endDate?: Date
  status?: string
  keyword?: string
  page?: number
  pageSize?: number
}

function buildDateParam(d: Date | undefined) {
  return d ? format(d, 'yyyy-MM-dd') : undefined
}

function buildParams(filters: OrderFilters) {
  const { storeId, startDate, endDate, status, keyword, page, pageSize } = filters
  return {
    ...(storeId ? { storeId } : {}),
    ...(startDate ? { startDate: buildDateParam(startDate) } : {}),
    ...(endDate ? { endDate: buildDateParam(endDate) } : {}),
    ...(status && status !== 'all' ? { status } : {}),
    ...(keyword ? { keyword } : {}),
    ...(page ? { page } : {}),
    ...(pageSize ? { pageSize } : {}),
  }
}

export function useOrders(filters: OrderFilters) {
  const params = buildParams({ ...filters, pageSize: filters.pageSize ?? 500 })
  return useQuery<OrderListResponse>({
    queryKey: ['orders', params],
    queryFn: () => request.get('/orders', { params }),
  })
}

export function useOrdersSummary(filters: Omit<OrderFilters, 'page' | 'pageSize'>) {
  const params = buildParams(filters)
  return useQuery<OrderSummaryResponse>({
    queryKey: ['orders-summary', params],
    queryFn: () => request.get('/orders/summary', { params }),
  })
}

export function useOrdersExport(filters: Omit<OrderFilters, 'page' | 'pageSize'>) {
  const params = buildParams(filters)
  return useQuery<Blob>({
    queryKey: ['orders-export', params],
    queryFn: () =>
      request.get('/orders/export', { params, responseType: 'blob' }),
    enabled: false,
  })
}
