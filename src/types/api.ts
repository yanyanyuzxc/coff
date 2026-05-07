// Auto-generated from docs/api-docs.json (OpenAPI 3.0)
// DO NOT edit manually — regenerate from the spec when the backend changes.

// ---------------------------------------------------------------------------
// Generic wrapper — request.ts interceptor unwraps .data before hooks see it
// ---------------------------------------------------------------------------
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

// ---------------------------------------------------------------------------
// Shared / pagination
// ---------------------------------------------------------------------------
export interface PagedResponse<T> {
  total: number
  page: number
  pageSize: number
  items: T[]
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export interface AdminLoginRequest {
  username: string
  password: string
}

export interface AdminInfo {
  id?: string
  username?: string
  nickname?: string
}

export interface AdminLoginResponse {
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
  admin?: AdminInfo
}

export interface AdminTokenPair {
  accessToken?: string
  refreshToken?: string
  expiresIn?: number
}

export interface AdminRefreshTokenRequest {
  refreshToken: string
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
export interface SkuDistributionItem {
  name?: string
  count?: number
  revenue?: number
}

export interface TodayRevenue {
  amount?: number
  growthRate?: number
}

export interface TodayOrders {
  count?: number
  growthRate?: number
}

export interface UserGrowth {
  newUsers?: number
  growthRate?: number
}

export interface MerchantStats {
  totalStores?: number
  activeStores?: number
}

export interface DashboardKpiResponse {
  todayRevenue?: TodayRevenue
  todayOrders?: TodayOrders
  userGrowth?: UserGrowth
  merchantStats?: MerchantStats
  skuDistribution?: SkuDistributionItem[]
}

export interface ActiveOrder {
  orderId?: string
  storeName?: string
  customerName?: string
  amount?: number
  status?: string
  createdAt?: string
}

export interface OrderItem {
  name?: string
  qty?: number
}

export interface OrderStreamResponse {
  items?: ActiveOrder[]
}

export interface StoreMapSummary {
  totalStores?: number
  activeStores?: number
  totalRevenue?: number
}

export interface StoreMapItem {
  storeId?: string
  storeName?: string
  latitude?: number
  longitude?: number
  status?: string
  todayOrders?: number
  todayRevenue?: number
}

export interface StoreMapResponse {
  summary?: StoreMapSummary
  stores?: StoreMapItem[]
}

export interface AlertItem {
  id?: string
  type?: string
  message?: string
  level?: string
  storeId?: string
  storeName?: string
  createdAt?: string
}

export interface AlertsResponse {
  items?: AlertItem[]
}

// ---------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------
export interface StoreResponse {
  id?: string
  name?: string
  status?: string
  address?: string
  contactPhone?: string
  headBarista?: string
  coffeeMachineModel?: string
  grinderModel?: string
  storeDescription?: string
  storeMessage?: string
  longitude?: number
  latitude?: number
  createdAt?: string
  updatedAt?: string
}

export interface StoreListResponse extends PagedResponse<StoreResponse> {}

export interface CreateStoreRequest {
  name: string
  status?: string
  address?: string
  contactPhone?: string
  headBarista?: string
  coffeeMachineModel?: string
  grinderModel?: string
  storeDescription?: string
  storeMessage?: string
  longitude?: number
  latitude?: number
}

export interface UpdateStoreRequest {
  name?: string
  address?: string
  contactPhone?: string
  headBarista?: string
  coffeeMachineModel?: string
  grinderModel?: string
  storeDescription?: string
  storeMessage?: string
  longitude?: number
  latitude?: number
}

export interface UpdateStoreStatusRequest {
  status?: string
}

export interface StoreStatusResponse {
  id?: string
  status?: string
}

export interface StoreOverviewResponse {
  totalStores?: number
  activeStores?: number
}

export interface StoreDailySummaryResponse {
  todayOrders?: number
  todayOrdersChange?: number
  todayRevenue?: number
  todayRevenueChange?: number
  avgServingTime?: number
  completionRate?: number
}

export interface AutoModeRequest {
  enabled: boolean
}

export interface AutoModeResponse {
  autoModeEnabled?: boolean
}

// ---------------------------------------------------------------------------
// Store Accounts
// ---------------------------------------------------------------------------
export interface StoreAccountResponse {
  id?: string
  phone?: string
  role?: string
  enabled?: boolean
  storeId?: string
}

export interface CreateStoreAccountRequest {
  /** Pattern: ^1\d{10}$ */
  phone: string
}

export interface UpdateAccountEnabledRequest {
  enabled: boolean
}

export interface AccountEnabledResponse {
  id?: string
  enabled?: boolean
}

// ---------------------------------------------------------------------------
// Login Logs
// ---------------------------------------------------------------------------
export interface LoginLogResponse {
  time?: string
  account?: string
  ip?: string
  result?: string
}

export type PagedResponseLoginLogResponse = PagedResponse<LoginLogResponse>

// ---------------------------------------------------------------------------
// Join Applications
// ---------------------------------------------------------------------------
export interface JoinApplicationResponse {
  id?: string
  phone?: string
  status?: string
  user_id?: string
  store_id?: string
  store_name?: string
  review_notes?: string
  created_at?: string
}

export interface JoinApplicationListResponse {
  total?: number
  page?: number
  pageSize?: number
  items?: JoinApplicationResponse[]
  pending_count?: number
}

export interface ApproveApplicationRequest {
  review_notes?: string
}

export interface ApproveApplicationResponse {
  application_id?: string
  application_status?: string
  store_id?: string
  store_name?: string
}

export interface InviteApplicationResponse {
  status?: string
  phone?: string
  application_id?: string
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export interface OrderItemDto {
  name?: string
  qty?: number
}

export interface OrderResponse {
  items?: OrderItemDto[]
  notes?: string
  status?: string
  order_no?: string
  store_id?: string
  store_name?: string
  user_id?: string
  customer_name?: string
  customer_phone?: string
  total_amount?: number
  coupon_id?: string
  coupon_name?: string
  coupon_discount?: number
  kaka_bean_discount?: number
  kaka_bean_count?: number
  paid_amount?: number
  payment_method?: string
  bean_reward?: number
  created_at?: string
  updated_at?: string
}

export interface OrderListResponse extends PagedResponse<OrderResponse> {}

export interface OrderSummaryResponse {
  order_count?: number
  total_amount_sum?: number
  coupon_discount_sum?: number
  kaka_bean_discount_sum?: number
  paid_amount_sum?: number
  bean_reward_sum?: number
}

// ---------------------------------------------------------------------------
// Finance / Settlement
// ---------------------------------------------------------------------------
export interface FinanceSummaryResponse {
  totalRevenue?: number
  totalSettlement?: number
  pendingSettlement?: number
  totalPlatformFee?: number
}

export interface SettlementResponse {
  id?: string
  storeId?: string
  storeName?: string
  periodStart?: string
  periodEnd?: string
  orderCount?: number
  orderTotal?: number
  couponCount?: number
  couponCost?: number
  platformFee?: number
  settlementAmount?: number
  status?: string
  confirmedAt?: string
}

export interface SettlementSummary {
  totalAmount?: number
  pendingAmount?: number
  confirmedAmount?: number
}

export interface SettlementItem {
  id?: string
  storeId?: string
  storeName?: string
  periodStart?: string
  periodEnd?: string
  settlementAmount?: number
  status?: string
}

export interface SettlementListResponse {
  total?: number
  page?: number
  pageSize?: number
  items?: SettlementItem[]
  summary?: SettlementSummary
}

export interface TrendPoint {
  date?: string
  value?: number
}

export interface OperationTrendResponse {
  points?: TrendPoint[]
}

export interface FundPoolResponse {
  totalPool?: number
  availablePool?: number
  frozenPool?: number
}

export interface CashFlowItem {
  date?: string
  inflow?: number
  outflow?: number
  net?: number
}

export interface CashflowResponse {
  items?: CashFlowItem[]
}

export interface PayableItem {
  storeId?: string
  storeName?: string
  amount?: number
  dueDate?: string
  status?: string
}

export interface PayablesResponse {
  items?: PayableItem[]
  totalAmount?: number
}

// ---------------------------------------------------------------------------
// Marketing / Coupons / Campaigns
// ---------------------------------------------------------------------------
export interface CouponResponse {
  id?: string
  name?: string
  type?: string
  value?: number
  minOrder?: number
  validityMode?: string
  validDays?: number
  validityDateStart?: string
  validityDateEnd?: string
  totalQuota?: number
  perUserLimit?: number
  allowStacking?: boolean
  storeScope?: string
  storeIds?: string[]
  skuScope?: string
  skuIds?: string[]
  status?: string
  createdAt?: string
}

export interface CouponCreateRequest {
  name: string
  type: string
  value: number
  minOrder?: number
  validityMode?: string
  validDays?: number
  validityDateStart?: string
  validityDateEnd?: string
  totalQuota?: number
  perUserLimit?: number
  allowStacking?: boolean
  storeScope?: string
  storeIds?: string[]
  skuScope?: string
  skuIds?: string[]
}

export interface CouponUpdateRequest {
  name?: string
  type?: string
  value?: number
  minOrder?: number
  validityMode?: string
  validDays?: number
  validityDateStart?: string
  validityDateEnd?: string
  totalQuota?: number
  perUserLimit?: number
  allowStacking?: boolean
  storeScope?: string
  storeIds?: string[]
  skuScope?: string
  skuIds?: string[]
}

export interface CouponStatusRequest {
  status: string
}

export type PagedResponseCouponResponse = PagedResponse<CouponResponse>

export interface CouponAnalyticsItem {
  couponId?: string
  couponName?: string
  type?: string
  totalIssued?: number
  usedCount?: number
  redemptionRate?: number
  remaining?: number
}

export type PagedResponseCouponAnalyticsItem = PagedResponse<CouponAnalyticsItem>

export interface SendCouponRequest {
  couponId: string
}

export interface SendCouponResponse {
  sentCount?: number
}

export interface CampaignResponse {
  id?: string
  name?: string
  couponId?: string
  couponName?: string
  targetSegment?: string
  targetCount?: number
  startAt?: string
  endAt?: string
  status?: string
  sentCount?: number
  usedCount?: number
  audienceTags?: string[]
  recencyMin?: number
  recencyMax?: number
  frequencyMin?: number
  frequencyMax?: number
  monetaryMin?: number
  monetaryMax?: number
  createdAt?: string
}

export interface CampaignCreateRequest {
  name: string
  couponId?: string
  targetSegment?: string
  targetCount?: number
  startAt?: string
  endAt?: string
  audienceTags?: string[]
  recencyMin?: number
  recencyMax?: number
  frequencyMin?: number
  frequencyMax?: number
  monetaryMin?: number
  monetaryMax?: number
}

export interface CampaignStatusRequest {
  status: string
}

export type PagedResponseCampaignResponse = PagedResponse<CampaignResponse>

export interface CampaignAnalyticsItem {
  campaignId?: string
  campaignName?: string
  couponName?: string
  sent?: number
  claimed?: number
  used?: number
  redemptionRate?: number
  revenue?: number
  couponCost?: number
  roi?: number
}

export type PagedResponseCampaignAnalyticsItem = PagedResponse<CampaignAnalyticsItem>

export interface MarketingOverviewResponse {
  totalCoupons?: number
  activeCampaigns?: number
}

export interface AudienceEstimateRequest {
  targetSegment?: string
  audienceTags?: string[]
  recencyMin?: number
  recencyMax?: number
  frequencyMin?: number
  frequencyMax?: number
  monetaryMin?: number
  monetaryMax?: number
}

export interface AudienceEstimateResponse {
  estimatedCount?: number
}

// ---------------------------------------------------------------------------
// Users / Reviews
// ---------------------------------------------------------------------------
export interface UserItem {
  id?: string
  phone?: string
  registeredAt?: string
  lastConsumeAt?: string
  totalOrders?: number
  frequency?: string
  preference?: string
  preferenceTag?: string
  kakaBeans?: number
}

export interface UserListResponse extends PagedResponse<UserItem> {}

export interface UserOverviewResponse {
  totalUsers?: number
  weeklyNewUsers?: number
  weeklyNewUsersGrowthRate?: number
  repurchaseEliteRatio?: number
  avgOrderValue?: number
  avgOrderValueGrowthRate?: number
}

export interface Gender {
  femaleRatio?: number
  maleRatio?: number
}

export interface PurchaseTimeSlots {
  morningRatio?: number
  noonRatio?: number
  afternoonRatio?: number
}

export interface FlavorPreference {
  americanoRatio?: number
  latteRatio?: number
  otherRatio?: number
}

export interface RegionRatio {
  name?: string
  ratio?: number
}

export interface UserInsightResponse {
  gender?: Gender
  topRegions?: RegionRatio[]
  purchaseTimeSlots?: PurchaseTimeSlots
  flavorPreference?: FlavorPreference
}

export interface UserSegmentResponse {
  id?: string
  name?: string
  count?: number
  percentage?: number
  rule?: string
}

export interface RepurchaseTrendPointResponse {
  week?: string
  repurchaseRate?: number
}

export interface UserCouponResponse {
  id?: string
  userId?: string
  couponId?: string
  couponName?: string
  storeId?: string
  storeName?: string
  status?: string
  receivedAt?: string
  usedAt?: string
}

export type PagedResponseUserCouponResponse = PagedResponse<UserCouponResponse>

export interface SegmentCouponResponse {
  id?: string
  name?: string
  description?: string
  targetSegment?: string
}

export interface ReviewResponse {
  id?: string
  rating?: number
  comment?: string
  customerName?: string
  createdAt?: string
  storeId?: string
  storeName?: string
}

export interface StarDistribution {
  star?: number
  count?: number
  ratio?: number
}

export interface ReviewStatsResponse {
  avgRating?: number
  positiveRatio?: number
  totalReviews?: number
  distribution?: StarDistribution[]
}

// ---------------------------------------------------------------------------
// Supply Chain — Products / BOM / Materials
// ---------------------------------------------------------------------------
export interface SupplyProductResponse {
  id?: string
  name?: string
  price?: number
  isActive?: boolean
  imageUrl?: string
}

export interface CreateSupplyProductRequest {
  name: string
  /** minimum: 0.01 */
  price: number
  isActive: boolean
  imageUrl?: string
}

export interface UpdateSupplyProductRequest {
  name?: string
  price?: number
  isActive?: boolean
  imageUrl?: string
}

export interface UpdateProductStatusRequest {
  isActive: boolean
}

export interface ProductListItemResponse {
  id?: string
  name?: string
  price?: number
  isActive?: boolean
  imageUrl?: string
  bomConfigured?: boolean
}

export interface BOMItemResponse {
  id?: string
  materialId?: string
  materialName?: string
  unitUsage?: string
  mainCategory?: string
  subCategory?: string
  materialCost?: number
  usageQuantity?: number
}

export interface BOMItemCreateRequest {
  materialId: string
  /** minimum: 1 */
  usageQuantity: number
}

export interface BOMItemsBatchCreateRequest {
  items: BOMItemCreateRequest[]
}

export interface UpdateBOMItemRequest {
  /** minimum: 1 */
  usageQuantity: number
}

export interface ProductBOMDetailResponse {
  productId?: string
  productName?: string
  totalCostPerCup?: number
  items?: BOMItemResponse[]
}

export interface SupplyMaterialResponse {
  id?: string
  name?: string
  mainCategory?: string
  subCategory?: string
  category?: string
  unitPurchase?: string
  unitUsage?: string
  conversionRate?: number
  supplyMode?: string
  cost?: number
  minPackageUnit?: number
  fullCapacity?: number
  iconUrl?: string
  usagePerCup?: number
  supplier?: string
}

export interface CreateSupplyMaterialRequest {
  name: string
  mainCategory: string
  subCategory: string
  category: string
  unitPurchase: string
  unitUsage: string
  /** minimum: 1 */
  conversionRate: number
  supplyMode: string
  purchasePrice?: number
  minPackageUnit?: number
  fullCapacity?: number
  iconUrl?: string
  usagePerCup?: number
  supplier?: string
}

export interface UpdateSupplyMaterialRequest {
  name?: string
  mainCategory?: string
  subCategory?: string
  category?: string
  unitPurchase?: string
  unitUsage?: string
  conversionRate?: number
  supplyMode?: string
  purchasePrice?: number
  minPackageUnit?: number
  fullCapacity?: number
  iconUrl?: string
  usagePerCup?: number
  supplier?: string
}

export interface SkuShareConfigResponse {
  productId?: string
  productName?: string
  price?: number
  shareMode?: string      // 'RATE' | 'FIXED_AMOUNT'
  shareRate?: number      // 0~1，shareMode=RATE 时有值
  shareAmount?: number    // 元，shareMode=FIXED_AMOUNT 时有值
  updatedAt?: string
}

export interface SkuShareConfigListResponse {
  total?: number
  items?: SkuShareConfigResponse[]
}

export interface SetSkuShareRequest {
  shareMode: string       // 'RATE' | 'FIXED_AMOUNT'
  shareRate?: number      // 0~1
  shareAmount?: number    // 元，>=0
}

// ---------------------------------------------------------------------------
// Supply Chain — HQ Inventory
// ---------------------------------------------------------------------------
export interface HqInventoryItemResponse {
  id?: string
  materialId?: string
  materialName?: string
  unitUsage?: string
  currentQty?: number
  pendingShipmentQty?: number
  weightedAvgPrice?: number
  batchNo?: string
  batchProductionDate?: string
  batchExpiryDate?: string
}

export interface AdjustHqInventoryRequest {
  /** minimum: 0 */
  actualQty: number
  reason: string
}

export interface HqInventoryLogResponse {
  id?: string
  materialId?: string
  materialName?: string
  type?: string
  refId?: string
  previousQty?: number
  newQty?: number
  diff?: number
  reason?: string
  createdAt?: string
}

export type HqInventoryLogPageResponse = PagedResponse<HqInventoryLogResponse>

export interface HqInboundResponse {
  id?: string
  materialId?: string
  materialName?: string
  supplier?: string
  purchaseQty?: number
  unitPurchase?: string
  unitPrice?: number
  totalCost?: number
  batchNo?: string
  productionDate?: string
  expiryDate?: string
  createdAt?: string
}

export interface CreateHqInboundRequest {
  materialId: string
  supplier: string
  /** minimum: 1 */
  purchaseQty: number
  /** minimum: 0.01 */
  unitPrice: number
  batchNo?: string
  productionDate?: string
  expiryDate?: string
}

export interface HqOutboundItemDto {
  id?: string
  materialId?: string
  materialName?: string
  unitUsage?: string
  quantity?: number
}

export interface HqOutboundResponse {
  id?: string
  storeId?: string
  storeName?: string
  status?: string
  logisticsNo?: string
  notes?: string
  shippedAt?: string
  createdAt?: string
  items?: HqOutboundItemDto[]
}

export interface ShipHqOutboundRequest {
  notes?: string
}

export interface DeliveryNoteItemDto {
  seq?: number
  materialName?: string
  quantity?: number
  unit?: string
}

export interface DeliveryNoteResponse {
  logisticsNo?: string
  storeName?: string
  storeAddress?: string
  shippedAt?: string
  items?: DeliveryNoteItemDto[]
}

// ---------------------------------------------------------------------------
// Supply Chain — Store Inventory
// ---------------------------------------------------------------------------
export interface MaterialSnapshotItem {
  materialId?: string
  materialName?: string
  unitUsage?: string
  currentQuantity?: number
  fullCapacity?: number
  currentPct?: number
  restockPct?: number
  shutdownPct?: number
}

export interface StoreInventorySnapshotResponse {
  storeId?: string
  storeName?: string
  materials?: MaterialSnapshotItem[]
}

export interface StoreInventoryMonitorItem {
  storeId?: string
  storeCode?: string
  storeName?: string
  bottleneckMaterialName?: string
  bottleneckCurrentQty?: number
  bottleneckFullCapacity?: number
  bottleneckPct?: number
  daysToClose?: number
  status?: string
}

export interface StoreInventoryMonitorResponse {
  items?: StoreInventoryMonitorItem[]
}

export interface StoreInventoryOverviewResponse {
  normalCount?: number
  warningCount?: number
  meltdownCount?: number
}

// ---------------------------------------------------------------------------
// Supply Chain — Replenishment
// ---------------------------------------------------------------------------
export interface ReplenishmentPolicyItem {
  materialId?: string
  materialName?: string
  storeId?: string
  fullCapacity?: number
  mpu?: number
  restockPct?: number
  shutdownPct?: number
  dailyAvg?: number
}

export interface ReplenishmentPoliciesResponse {
  items?: ReplenishmentPolicyItem[]
}

export interface UpsertReplenishmentPolicyRequest {
  /** 0–100 */
  restockPct: number
  /** 0–100 */
  shutdownPct: number
  /** 0–100 */
  replenishTo?: number
  enabled?: boolean
}

export interface BatchApplyPolicyRequest {
  materialId: string
  storeIds: string[]
  restockPct?: number
  shutdownPct?: number
}

export interface BatchApplyPolicyResponse {
  updatedCount?: number
}

export interface MaterialSuggestion {
  materialId?: string
  materialName?: string
  unitPurchase?: string
  currentQty?: number
  fullCapacity?: number
  gap?: number
  suggestedQty?: number
  merchantAddQty?: number
  finalQty?: number
}

export interface StoreSuggestion {
  storeId?: string
  storeName?: string
  storeAddress?: string
  storePhone?: string
  materials?: MaterialSuggestion[]
  urgent?: boolean
}

export interface Summary {
  pendingStoreCount?: number
  totalMaterialItems?: number
  estimatedDeliveryDate?: string
}

export interface ReplenishmentSuggestionsResponse {
  summary?: Summary
  stores?: StoreSuggestion[]
}

export interface ItemEntry {
  materialId: string
  /** minimum: 0 */
  actualQty: number
}

export interface MaterialDispatch {
  materialId: string
  finalQty: number
}

export interface StoreDispatch {
  storeId: string
  materials: MaterialDispatch[]
}

export interface DispatchRequest {
  stores: StoreDispatch[]
}

export interface DispatchResponse {
  dispatchedStoreCount?: number
  cancelledBatchCount?: number
}

// ---------------------------------------------------------------------------
// Supply Chain — Stocktake
// ---------------------------------------------------------------------------
export interface StocktakeItem {
  materialId?: string
  materialName?: string
  unitUsage?: string
  theoreticalQty?: number
  industryLossRate?: number
  allowedLoss?: number
  actualQty?: number
}

export interface StocktakeDataResponse {
  storeId?: string
  storeName?: string
  items?: StocktakeItem[]
}

export interface StocktakeConfirmRequest {
  items: ItemEntry[]
}

export interface StocktakeConfirmResponse {
  updatedCount?: number
}

// ---------------------------------------------------------------------------
// Supply Chain — Restocking / Merchant Requests
// ---------------------------------------------------------------------------
export interface RestockItemDto {
  id?: string
  materialId?: string
  materialName?: string
  unitPurchase?: string
  quantity?: number
  sourceType?: string
}

export interface RestockBatchResponse {
  id?: string
  storeId?: string
  status?: string
  deliveryDate?: string
  notes?: string
  createdAt?: string
  items?: RestockItemDto[]
}

export interface RestockBatchCreateRequest {
  storeId: string
  items: ItemEntry[]
}

export interface MerchantRequestItemDto {
  materialId?: string
  materialName?: string
  requestQty?: number
  theoreticalQty?: number
  approvedQty?: number
  stockpileSuspicion?: boolean
}

export interface MerchantRequestResponse {
  id?: string
  storeId?: string
  storeName?: string
  reason?: string
  status?: string
  logisticsNo?: string
  createdAt?: string
  items?: MerchantRequestItemDto[]
}

export interface MerchantRequestCreateRequest {
  storeId: string
  reason: string
  items: ItemEntry[]
}

export interface MerchantRequestListResponse {
  items?: MerchantRequestResponse[]
}

export interface ItemApproval {
  materialId: string
  /** minimum: 0 */
  approvedQty: number
}

export interface ApproveMerchantRequestBody {
  items: ItemApproval[]
}

export interface RejectMerchantRequestBody {
  reason?: string
}

// ---------------------------------------------------------------------------
// Supply Chain — Inventory Adjustments
// ---------------------------------------------------------------------------
export interface InventoryAdjustmentItem {
  id?: string
  storeId?: string
  storeName?: string
  materialId?: string
  materialName?: string
  previousQty?: number
  newQty?: number
  diff?: number
  reason?: string
  createdAt?: string
}

export interface InventoryAdjustmentListResponse {
  items?: InventoryAdjustmentItem[]
}

export interface InventoryAdjustmentCreateRequest {
  storeId: string
  materialId: string
  /** minimum: 0 */
  actualQty: number
  reason: string
  forceConfirm?: boolean
}

// ---------------------------------------------------------------------------
// Supply Chain — DOS / Direct Supply
// ---------------------------------------------------------------------------
export interface StoreDosStat {
  storeId?: string
  storeName?: string
  dos?: number
  status?: string
  bottleneckMaterialId?: string
  bottleneckMaterialName?: string
}

export interface DosSnapshotResponse {
  summary?: Summary
  stores?: StoreDosStat[]
}

export interface DirectSupplyLedgerResponse {
  id?: string
  instructionDate?: string
  supplier?: string
  storeId?: string
  storeName?: string
  materialId?: string
  materialName?: string
  orderQty?: number
  unitPurchase?: string
  status?: string
}

// ---------------------------------------------------------------------------
// OSS
// ---------------------------------------------------------------------------
export interface PresignedUrlResponse {
  presignedUrl?: string
  objectUrl?: string
  contentType?: string
}
