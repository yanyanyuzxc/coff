import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── 类型定义 ───────────────────────────────────────────────

export interface CouponItem {
  id: string
  name: string
  type: string
  category: 'product' | 'delivery'
  value: number
  minOrder: number
  validityMode: string
  validDays: number
  validityDateStart: string | null
  validityDateEnd: string | null
  totalQuota: number | null
  perUserLimit: number
  allowStacking: boolean | null
  storeScope: string
  storeIds: string[]
  skuScope: string
  skuIds: string[]
  status: string
  createdAt: string
}

export interface CampaignItem {
  id: string
  name: string
  couponId: string
  couponName: string
  triggerType: string
  targetSegment: string
  targetCount: number
  startAt: string | null
  endAt: string | null
  status: string
  sentCount: number
  usedCount: number
  audienceTags: string[]
  recencyMin: number | null
  recencyMax: number | null
  frequencyMin: number | null
  frequencyMax: number | null
  monetaryMin: number | null
  monetaryMax: number | null
  createdAt: string
}

interface PagedResult<T> {
  total: number
  page: number
  pageSize: number
  items: T[]
}

export interface MarketingOverview {
  totalCoupons: number
  activeCampaigns: number
}

export interface CouponAnalyticsItem {
  couponId: string
  couponName: string
  type: string
  totalIssued: number
  usedCount: number
  redemptionRate: number
  remaining: number
}

export interface CampaignAnalyticsItem {
  campaignId: string
  campaignName: string
  couponName: string
  sent: number
  claimed: number
  used: number
  redemptionRate: number
  revenue: number
  couponCost: number
  roi: number
}

export interface CreateCouponPayload {
  name: string
  type: string
  category: 'product' | 'delivery'
  value: number
  minOrder: number
  validityMode: string
  validDays: number | null
  validityDateStart: string | null
  validityDateEnd: string | null
  totalQuota: number | null
  perUserLimit: number
  allowStacking: boolean | null
  storeScope: string
  storeIds: string[]
  skuScope: string
  skuIds: string[]
}

export interface CreateCampaignPayload {
  name: string
  couponId: string | null
  triggerType: string
  targetSegment: string
  targetCount: number
  startAt: string | null
  endAt: string | null
  audienceTags: string[]
  recencyMin: number | null
  recencyMax: number | null
  frequencyMin: number | null
  frequencyMax: number | null
  monetaryMin: number | null
  monetaryMax: number | null
}

export interface AudienceEstimatePayload {
  targetSegment: string
  audienceTags: string[]
  recencyMin: number | null
  recencyMax: number | null
  frequencyMin: number | null
  frequencyMax: number | null
  monetaryMin: number | null
  monetaryMax: number | null
}

// ─── 营销总览 KPI ────────────────────────────────────────────

export function useMarketingOverview() {
  return useQuery<MarketingOverview>({
    queryKey: ['marketing', 'overview'],
    queryFn: () => request.get('/marketing/overview'),
    staleTime: 30_000,
  })
}

// ─── 营销分析 ─────────────────────────────────────────────────

export function useCampaignAnalytics(page = 1, pageSize = 50) {
  return useQuery<PagedResult<CampaignAnalyticsItem>>({
    queryKey: ['marketing', 'analytics', 'campaigns', page, pageSize],
    queryFn: () => request.get('/marketing/analytics/campaigns', { params: { page, pageSize } }),
  })
}

export function useCouponAnalytics(page = 1, pageSize = 50) {
  return useQuery<PagedResult<CouponAnalyticsItem>>({
    queryKey: ['marketing', 'analytics', 'coupons', page, pageSize],
    queryFn: () => request.get('/marketing/analytics/coupons', { params: { page, pageSize } }),
  })
}

// ─── 券模板 CRUD ──────────────────────────────────────────────

export function useCoupons(page = 1, pageSize = 50) {
  return useQuery<PagedResult<CouponItem>>({
    queryKey: ['coupons', page, pageSize],
    queryFn: () => request.get('/coupons', { params: { page, pageSize } }),
  })
}

export function useCreateCoupon() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCouponPayload) => request.post('/coupons', payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  })
}

export function useUpdateCoupon() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateCouponPayload }) =>
      request.put(`/coupons/${id}`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  })
}

export function useUpdateCouponStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      request.patch(`/coupons/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  })
}

// ─── 营销活动 CRUD ────────────────────────────────────────────

export function useCampaigns(page = 1, pageSize = 50) {
  return useQuery<PagedResult<CampaignItem>>({
    queryKey: ['campaigns', page, pageSize],
    queryFn: () => request.get('/campaigns', { params: { page, pageSize } }),
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCampaignPayload) => request.post('/campaigns', payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
  })
}

export function useCampaign(id: string | null | undefined) {
  return useQuery<CampaignItem>({
    queryKey: ['campaigns', id],
    queryFn: () => request.get(`/campaigns/${id}`),
    enabled: !!id,
  })
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateCampaignPayload }) =>
      request.put(`/campaigns/${id}`, payload),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] })
      queryClient.invalidateQueries({ queryKey: ['campaigns', vars.id] })
    },
  })
}

export function useUpdateCampaignStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      request.patch(`/campaigns/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
  })
}

// ─── 受众估算 ─────────────────────────────────────────────────

export function useAudienceEstimate() {
  return useMutation<{ estimatedCount: number }, Error, AudienceEstimatePayload>({
    mutationFn: (payload) => request.post('/campaigns/audience-estimate', payload),
  })
}

// ─── 用户券记录反查 ───────────────────────────────────────────

export interface UserCouponLogItem {
  receivedAt: string | null
  couponName: string
  storeName: string | null
  status: string
  usedAt: string | null
}

export function useUserCouponLogs(phone: string, page = 1, pageSize = 20) {
  return useQuery<PagedResult<UserCouponLogItem>>({
    queryKey: ['user-coupons', phone, page, pageSize],
    queryFn: () => request.get('/users/coupons', { params: { phone, page, pageSize } }),
    enabled: !!phone,
    retry: false,
  })
}
