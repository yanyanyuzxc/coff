import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import request from "@/lib/request";

export interface Settlement {
  id: string;
  storeId: string;
  storeName: string;
  periodStart: string;
  periodEnd: string;
  orderCount: number;
  orderTotal: number;
  couponCount: number;
  couponCost: number;
  platformFee: number;
  /** 物料/BOM 成本，后端聚合自该结算周期内已售商品 BOM */
  bomCost?: number;
  /** 该结算周期内合并的赔偿单总额 */
  compensationTotal?: number;
  settlementAmount: number;
  status: "pending" | "completed";
  confirmedAt?: string;
}

/** GET /finance/summary */
export function useFinanceSummary() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "summary"],
    queryFn: () => request.get<{
      totalRevenue: number;
      todayRevenue: number;
      materialCost: number;
      materialCostRate: number;
      grossMargin: number;
      pendingSettlement: number;
      pendingSettlementRate: number;
      couponCost: number;
      couponCostRate: number;
    }>("/finance/summary"),
  });

  return {
    data: data ?? {
      totalRevenue: 0,
      todayRevenue: 0,
      materialCost: 0,
      materialCostRate: 0,
      grossMargin: 0,
      pendingSettlement: 0,
      pendingSettlementRate: 0,
      couponCost: 0,
      couponCostRate: 0,
    },
    loading: isLoading,
  };
}

/** GET /finance/cashflow */
export function useCashflowData() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "cashflow"],
    queryFn: () => request.get<{
      grossProfit: number;
      grossMargin: number;
      items: { itemName: string; amount: number; type: string; percentage: number }[];
    }>("/finance/cashflow"),
  });

  return { data, loading: isLoading };
}

/** GET /finance/operation-trend?granularity= */
export function useOperationTrend(granularity: "day" | "week" | "month") {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "operation-trend", granularity],
    queryFn: () => request.get<{
      granularity: string;
      items: {
        date: string;
        revenue: number;
        freight: number;
        freightRate: number;
        materialCost: number;
        materialRate: number;
        couponCost: number;
        couponRate: number;
        storeShare: number;
        storeShareRate: number;
        totalCost: number;
      }[];
    }>("/finance/operation-trend", { params: { granularity } }),
  });

  return { data, loading: isLoading };
}

/** GET /finance/fund-pool */
export function useFundPool() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "fund-pool"],
    queryFn: () => request.get<{ fundPoolAmount: number; fundPoolRate: number }>("/finance/fund-pool"),
  });

  return { data, loading: isLoading };
}

/** GET /finance/payables */
export function usePayables() {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "payables"],
    queryFn: () => request.get<{
      totalPayable: number;
      items: { category: string; amount: number; percentage: number }[];
    }>("/finance/payables"),
  });

  return { data, loading: isLoading };
}

/** GET /finance/settlements */
export function useSettlements(periodStart: string, periodEnd: string, status: string) {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "settlements", periodStart, periodEnd, status],
    enabled: !!periodStart && !!periodEnd,
    queryFn: () => request.get<{
      summary: {
        totalStores: number;
        totalOrders: number;
        orderTotal: number;
        couponCost: number;
        platformFee: number;
        settlementAmount: number;
      };
      total: number;
      page: number;
      pageSize: number;
      items: Settlement[];
    }>("/finance/settlements", {
      params: { periodStart, periodEnd, status },
    }),
  });

  const summary = data?.summary ?? {
    totalStores: 0,
    totalOrders: 0,
    orderTotal: 0,
    couponCost: 0,
    platformFee: 0,
    settlementAmount: 0,
  };

  return {
    settlements: data?.items ?? [],
    summary,
    loading: isLoading,
  };
}

/** 《总部营销赠饮原物料账单》单据明细（契约 §2.5）。金额单位：元。 */
export interface HqGiftBillItem {
  orderId: string;
  orderNumber: string;
  storeId: string;
  storeName: string;
  createdAt: string;
  cups: number;
  /** 是否下单补差垫资单（is_hq_subsidized=TRUE） */
  isHqSubsidized: boolean;
  /** 定责标签，platform 时为售后平台兜底；纯补差单可能为 null */
  claimResponsibility: string | null;
  /** 来源：subsidy=下单补差 / platform_fallback=售后平台兜底 / both=两者皆是 */
  sourceType: "subsidy" | "platform_fallback" | "both";
  bomMaterialCost: number;
  packagingCost: number;
  /** 原物料合计 = BOM 物料 + 包材 */
  materialCost: number;
  hqSubsidyAmount: number;
}

/** 赠饮账单整周期汇总（非当前页）。 */
export interface HqGiftBillSummary {
  orderCount: number;
  subsidyOrderCount: number;
  platformFallbackOrderCount: number;
  totalCups: number;
  bomMaterialCost: number;
  packagingCost: number;
  totalMaterialCost: number;
  hqSubsidyAmount: number;
}

const EMPTY_HQ_GIFT_SUMMARY: HqGiftBillSummary = {
  orderCount: 0,
  subsidyOrderCount: 0,
  platformFallbackOrderCount: 0,
  totalCups: 0,
  bomMaterialCost: 0,
  packagingCost: 0,
  totalMaterialCost: 0,
  hqSubsidyAmount: 0,
};

/** GET /finance/hq-gift-material-bill */
export function useHqGiftMaterialBill(
  periodStart: string,
  periodEnd: string,
  page: number,
  pageSize: number,
) {
  const { data, isLoading } = useQuery({
    queryKey: ["finance", "hq-gift-material-bill", periodStart, periodEnd, page, pageSize],
    enabled: !!periodStart && !!periodEnd,
    queryFn: () =>
      request.get<{
        periodStart: string;
        periodEnd: string;
        summary: HqGiftBillSummary;
        total: number;
        page: number;
        pageSize: number;
        items: HqGiftBillItem[];
      }>("/finance/hq-gift-material-bill", {
        params: { periodStart, periodEnd, page, pageSize },
      }),
  });

  return {
    items: data?.items ?? [],
    summary: data?.summary ?? EMPTY_HQ_GIFT_SUMMARY,
    total: data?.total ?? 0,
    loading: isLoading,
  };
}

/** POST /finance/settlements/{settlementId}/confirm */
export function useConfirmSettlement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (settlementId: string) =>
      request.post(`/finance/settlements/${settlementId}/confirm`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance", "settlements"] });
    },
  });
}
