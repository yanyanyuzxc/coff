import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── 门店相关类型 ───────────────────────────────────────────────────

export interface StoreData {
  id: string
  name: string
  status: string
  address: string
  contactPhone: string
  headBarista: string
  coffeeMachineModel: string
  grinderModel: string
  coffeeBeanInfo: string
  storeDescription: string
  storeMessage: string
  longitude: number
  latitude: number
  createdAt: string
  updatedAt: string
}

interface StoreListResponse {
  total: number
  page: number
  pageSize: number
  items: StoreData[]
}

interface StoreOverviewResponse {
  totalStores: number
  activeStores: number
}

interface StoreDailySummaryResponse {
  todayOrders: number
  todayOrdersChange: number
  todayRevenue: number
  todayRevenueChange: number
  avgServingTime: number
  completionRate: number
}

export interface CreateStorePayload {
  name: string
  status?: string
  address?: string
  contactPhone?: string
  headBarista?: string
  coffeeMachineModel?: string
  grinderModel?: string
  coffeeBeanInfo?: string
  storeDescription?: string
  storeMessage?: string
  longitude?: number
  latitude?: number
}

export interface UpdateStorePayload {
  name?: string
  address?: string
  contactPhone?: string
  headBarista?: string
  coffeeMachineModel?: string
  grinderModel?: string
  coffeeBeanInfo?: string
  storeDescription?: string
  storeMessage?: string
  longitude?: number
  latitude?: number
}

// ─── 账号相关类型 ───────────────────────────────────────────────────

export interface StoreAccount {
  id: string
  phone: string
  role: string
  enabled: boolean
  storeId: string
}

interface LoginLogResponse {
  time: string
  account: string
  ip: string
  result: string
}

interface LoginLogListResponse {
  total: number
  page: number
  pageSize: number
  items: LoginLogResponse[]
}

// ─── 加盟申请相关类型 ────────────────────────────────────────────────

export type AppStatus =
  | 'pending_contact'
  | 'invited'
  | 'submitted'
  | 'pending_signature'
  | 'signed_inactive'
  | 'completed'
  | 'rejected'

export interface JoinApplication {
  id: string
  phone: string
  status: AppStatus
  /** 批次②：审核通过时是否触发《开业扶持补充协议》（后端 camelCase 字段） */
  supplementaryAgreementTriggered: boolean | null
  user_id: string | null
  created_at: string
  updated_at: string
  // 店主信息
  owner_name: string | null
  owner_name_en: string | null
  // 门店基本信息
  store_id: string | null
  store_name: string | null
  store_name_en: string | null
  store_address: string | null
  store_location_lat: number | null
  store_location_lng: number | null
  // 门店介绍
  business_intro: string | null
  greeting_message: string | null
  store_features: string | null
  // 设备与经营
  coffee_machine_model: string | null
  grinder_model: string | null
  daily_peak_cups: number | null
  business_hours: string | null
  // 照片与资质
  store_front_photo: string | null
  store_interior_photo: string | null
  store_photo_urls: string[]
  business_license_url: string | null
  food_permit_url: string | null
  health_cert_url: string | null
  // 审核信息
  review_notes: string | null
  reviewed_at: string | null
}

interface JoinApplicationListResponse {
  total: number
  page: number
  pageSize: number
  items: JoinApplication[]
  pending_count: number
}

// ─── 批次②：签约链类型（review-pass / activate / contracts，后端 camelCase）──

export type ContractSignStatus = 'pending' | 'signed' | 'acknowledged'

export interface ContractItem {
  docType: string
  title: string
  requiresSignature: boolean
  signStatus: ContractSignStatus
  templateVersion: string
  /** 合同正文全文（Markdown），前端模拟 PDF 预览/下载用 */
  templateContent: string
  /** 法人手写签名图 URL；acknowledged 行为 null */
  signatureImageUrl: string | null
  legalRepName: string | null
  legalRepIdNoMasked: string | null
  faceVerifiedAt: string | null
  signedAt: string | null
}

export interface ContractListData {
  applicationId: string
  merchantId: string
  storeName: string
  supplementaryAgreementTriggered: boolean
  items: ContractItem[]
}

interface ReviewPassResult {
  applicationId: string
  applicationStatus: string
  supplementaryAgreementTriggered: boolean
  contractDocTypes: string[]
}

interface ActivateResult {
  applicationId: string
  applicationStatus: string
  storeId: string
  storeName: string
}

// ─── 门店列表 Hook ──────────────────────────────────────────────────

export function useStores() {
  const query = useQuery({
    queryKey: ['stores'],
    queryFn: () =>
      request.get<StoreListResponse>('/stores', {
        params: { page: 1, pageSize: 200 },
      }),
  })

  const stores = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const activeStores = stores.filter((s) => s.status === 'active')

  return {
    stores,
    loading: query.isLoading,
    isError: query.isError,
    activeStores,
    totalCount: total,
    activeCount: activeStores.length,
  }
}

// ─── 门店概览（KPI Header 用）──────────────────────────────────────

export function useStoreOverview() {
  return useQuery({
    queryKey: ['stores', 'overview'],
    queryFn: () => request.get<StoreOverviewResponse>('/stores/overview'),
  })
}

// ─── 门店当日汇总 ────────────────────────────────────────────────────

export function useStoreDailySummary(storeId: string | undefined) {
  return useQuery({
    queryKey: ['stores', storeId, 'daily-summary'],
    queryFn: () => request.get<StoreDailySummaryResponse>(`/stores/${storeId}/daily-summary`),
    enabled: !!storeId,
  })
}

// ─── 创建门店 ────────────────────────────────────────────────────────

export function useCreateStore() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateStorePayload) =>
      request.post<StoreData>('/stores', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stores'] })
    },
  })
}

// ─── 更新门店基础信息 ────────────────────────────────────────────────

export function useUpdateStore() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ storeId, payload }: { storeId: string; payload: UpdateStorePayload }) =>
      request.put<StoreData>(`/stores/${storeId}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stores'] })
    },
  })
}

// ─── 更新门店状态 ────────────────────────────────────────────────────

export function useUpdateStoreStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ storeId, status }: { storeId: string; status: string }) =>
      request.patch<{ id: string; status: string }>(`/stores/${storeId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stores'] })
    },
  })
}

// ─── 删除门店 ────────────────────────────────────────────────────────

export function useDeleteStore() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (storeId: string) => request.delete<void>(`/stores/${storeId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stores'] })
    },
  })
}

// ─── 门店账号列表 ────────────────────────────────────────────────────

export function useStoreAccounts(storeId: string | undefined) {
  return useQuery({
    queryKey: ['stores', storeId, 'accounts'],
    queryFn: () => request.get<StoreAccount[]>(`/stores/${storeId}/accounts`),
    enabled: !!storeId,
  })
}

// ─── 创建门店账号 ────────────────────────────────────────────────────

export function useCreateStoreAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ storeId, phone }: { storeId: string; phone: string }) =>
      request.post<StoreAccount>(`/stores/${storeId}/accounts`, { phone }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['stores', variables.storeId, 'accounts'] })
    },
  })
}

// ─── 切换账号启用状态 ────────────────────────────────────────────────

export function useToggleAccountEnabled() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      storeId,
      accountId,
      enabled,
    }: {
      storeId: string
      accountId: string
      enabled: boolean
    }) =>
      request.patch<{ id: string; enabled: boolean }>(
        `/stores/${storeId}/accounts/${accountId}/enabled`,
        { enabled },
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['stores', variables.storeId, 'accounts'] })
    },
  })
}

// ─── 重置账号密码 ────────────────────────────────────────────────────

export function useResetAccountPassword() {
  return useMutation({
    mutationFn: ({ storeId, accountId }: { storeId: string; accountId: string }) =>
      request.post<void>(`/stores/${storeId}/accounts/${accountId}/reset-password`, {}),
  })
}

// ─── 登录日志 ────────────────────────────────────────────────────────

export function useStoreLoginLogs(storeId: string | undefined) {
  return useQuery({
    queryKey: ['stores', storeId, 'login-logs'],
    queryFn: () =>
      request.get<LoginLogListResponse>(`/stores/${storeId}/login-logs`, {
        params: { page: 1, pageSize: 20 },
      }),
    enabled: !!storeId,
  })
}

// ─── 加盟申请列表 ────────────────────────────────────────────────────

export function useJoinApplications() {
  return useQuery({
    queryKey: ['join-applications'],
    queryFn: () =>
      request.get<JoinApplicationListResponse>('/join-applications', {
        params: { page: 1, pageSize: 50 },
      }),
  })
}

// ─── 加盟申请详情 ──────────────────────────────────────────────────────

export function useJoinApplicationDetail(applicationId: string | undefined) {
  return useQuery({
    queryKey: ['join-applications', applicationId],
    queryFn: () =>
      request.get<JoinApplication>(`/join-applications/${applicationId}`),
    enabled: !!applicationId,
  })
}

// ─── 通知商家登录 ─────────────────────────────────────────────────────

export function useNotifyLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (applicationId: string) =>
      request.post<{ status: string; phone: string; application_id: string }>(
        `/join-applications/${applicationId}/notify-login`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['join-applications'] })
    },
  })
}

// ─── 批次②：通过资料审核（submitted/invited → pending_signature）────────

export function useReviewPassApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      applicationId,
      supplementaryAgreement,
      reviewNotes,
    }: {
      applicationId: string
      supplementaryAgreement: boolean
      reviewNotes?: string
    }) =>
      request.post<ReviewPassResult>(
        `/join-applications/${applicationId}/review-pass`,
        { supplementaryAgreement, reviewNotes },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['join-applications'] })
    },
  })
}

// ─── 批次②：激活开店（signed_inactive → completed，开店初始化）──────────

export function useActivateApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ applicationId }: { applicationId: string }) =>
      request.post<ActivateResult>(`/join-applications/${applicationId}/activate`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['join-applications'] })
      queryClient.invalidateQueries({ queryKey: ['stores'] })
    },
  })
}

// ─── 批次②：已签署合同清单（signed_inactive / completed 可查）───────────

export function useApplicationContracts(applicationId: string | undefined) {
  return useQuery({
    queryKey: ['join-applications', applicationId, 'contracts'],
    queryFn: () =>
      request.get<ContractListData>(`/join-applications/${applicationId}/contracts`),
    enabled: !!applicationId,
  })
}

// ─── 审批拒绝 ────────────────────────────────────────────────────────

export function useRejectApplication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      applicationId,
      reason,
    }: {
      applicationId: string
      reason: string
    }) =>
      request.post<{
        application_id: string
        application_status: string
        phone: string
      }>(`/join-applications/${applicationId}/reject`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['join-applications'] })
    },
  })
}

// ─── 工具函数 ────────────────────────────────────────────────────────

export function getRandomStoreName(stores: StoreData[]): string {
  if (stores.length === 0) return '门店'
  return stores[Math.floor(Math.random() * stores.length)].name
}
