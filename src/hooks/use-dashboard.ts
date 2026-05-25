import { useQuery } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── KPI ────────────────────────────────────────────────────────────────────

interface SkuDistributionItem {
  productId: string
  productName: string
  proportion: number
}

export interface DashboardKpiResponse {
  merchantStats: { activeCount: number; totalCount: number }
  todayRevenue: { amount: number; trend: number }
  todayOrders: { count: number; trend: number }
  repurchaseRate: number
  userGrowth: { todayNew: number; totalRegistered: number }
  skuDistribution: SkuDistributionItem[]
}

export function useKPI() {
  return useQuery({
    queryKey: ['dashboard', 'kpi'],
    queryFn: () => request.get<DashboardKpiResponse>('/dashboard/kpi'),
    refetchInterval: 60_000,
  })
}

// ─── 实时订单流 ──────────────────────────────────────────────────────────────

export interface ActiveOrder {
  id: string
  orderNo: string
  status: string
  createdAt: string
  totalAmount: number
  storeName: string
  items: { productName: string; quantity: number }[]
}

export interface OrderStreamResponse {
  total: number
  items: ActiveOrder[]
}

export function useOrderStream() {
  return useQuery({
    queryKey: ['dashboard', 'orders', 'stream'],
    queryFn: () => request.get<OrderStreamResponse>('/dashboard/orders/stream'),
    refetchInterval: 10_000,
  })
}

// ─── 门店地图 ────────────────────────────────────────────────────────────────

export interface StoreMapItem {
  id: string
  name: string
  status: string
  longitude: number
  latitude: number
  loadLevel: string
  currentOrderCount: number
  orderCapacity: number
  todayOrderCount?: number
  city?: string // 前端推断，API 未返回
}

export interface StoreMapSummary {
  highLoadCount: number
  normalCount: number
  lowLoadCount: number
  inactiveCount: number
}

export interface StoreMapResponse {
  stores: StoreMapItem[]
  summary: StoreMapSummary
}

export function useStoreMap() {
  return useQuery({
    queryKey: ['dashboard', 'stores', 'map'],
    queryFn: () => request.get<StoreMapResponse>('/dashboard/stores/map'),
    refetchInterval: 30_000,
  })
}

// ─── 预警告警 ────────────────────────────────────────────────────────────────

export interface AlertItem {
  id: string
  type:
    | "order"
    | "supply"
    | "system"
    | "reputation"
    | "rating"
    | "merchant_offline"
    | "equipment"
    | "delivery_escalation"
  title: string
  detail: string
  triggeredAt: string
  severity: "high" | "medium" | "low"
}

export interface AlertsResponse {
  highCount: number
  items: AlertItem[]
}

export function useDashboardAlerts() {
  return useQuery({
    queryKey: ['dashboard', 'alerts'],
    queryFn: () => request.get<AlertsResponse>('/dashboard/alerts'),
    refetchInterval: 30_000,
  })
}
