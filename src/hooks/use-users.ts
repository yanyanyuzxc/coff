import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import request from "@/lib/request";

// ─── 概览 KPI ───────────────────────────────────────────────
export interface UserOverview {
  totalUsers: number;
  weeklyNewUsers: number;
  weeklyNewUsersGrowthRate: number;
  repurchaseEliteRatio: number;
  avgOrderValue: number;
  avgOrderValueGrowthRate: number;
}

export function useUserOverview() {
  return useQuery<UserOverview>({
    queryKey: ["users", "overview"],
    queryFn: () => request.get("/users/overview"),
  });
}

// ─── 用户特征 ────────────────────────────────────────────────
export interface UserInsights {
  gender: { femaleRatio: number; maleRatio: number };
  topRegions: { name: string; ratio: number }[];
  purchaseTimeSlots: {
    morningRatio: number;
    noonRatio: number;
    afternoonRatio: number;
  };
  flavorPreference: {
    americanoRatio: number;
    latteRatio: number;
    otherRatio: number;
  };
}

export function useUserInsights() {
  return useQuery<UserInsights>({
    queryKey: ["users", "insights"],
    queryFn: () => request.get("/users/insights"),
  });
}

// ─── 复购趋势 ────────────────────────────────────────────────
export interface RepurchaseTrendItem {
  week: string;
  repurchaseRate: number;
}

export function useRepurchaseTrend() {
  return useQuery<RepurchaseTrendItem[]>({
    queryKey: ["users", "repurchase-trend"],
    queryFn: () => request.get("/users/repurchase-trend"),
  });
}

// ─── 分层颜色映射（供组件共用） ────────────────────────────────
export const SEGMENT_COLORS: Record<string, string> = {
  new: "#22c55e",
  active: "#7c3aed",
  sleeping: "#f59e0b",
  lost: "#ef4444",
};

// ─── 用户分层 ────────────────────────────────────────────────
export interface UserSegment {
  id: string;
  name: string;
  count: number;
  percentage: number;
  rule: string;
}

export function useUserSegments() {
  return useQuery<UserSegment[]>({
    queryKey: ["users", "segments"],
    queryFn: () => request.get("/users/segments"),
  });
}

// ─── 分层可用券种 ─────────────────────────────────────────────
export interface SegmentCoupon {
  id: string;
  name: string;
  description: string;
  targetSegment: string;
  category: 'product' | 'delivery';
}

export function useSegmentCoupons(segmentId: string | null) {
  return useQuery<SegmentCoupon[]>({
    queryKey: ["users", "segments", segmentId, "coupons"],
    queryFn: () => request.get(`/users/segments/${segmentId}/coupons`),
    enabled: !!segmentId,
  });
}

// ─── 发券 Mutation ────────────────────────────────────────────
export interface SendCouponResponse {
  sentCount: number;
}

export function useSendCoupon() {
  const queryClient = useQueryClient();
  return useMutation<SendCouponResponse, Error, { segmentId: string; couponTemplateId: string }>({
    mutationFn: ({ segmentId, couponTemplateId }) =>
      request.post(`/users/segments/${segmentId}/send-coupon`, { couponTemplateId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users", "segments"] });
    },
  });
}
