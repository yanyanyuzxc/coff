import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import request from '@/lib/request'

// ─── System Settings (service radius) ────────────────────────────────────────

export interface SystemSettingsResponse {
  serviceRadiusMeters: number
  dosMeltdownThreshold: number
  dosWarningThreshold: number
  storeOrderCapacity: number | null
  uuDispatchTimeoutMinutes: number | null
  uuDriverCancelThreshold: number | null
  // ===== 资金流分账模型（Model A）新增配置 =====
  /** 单杯制作费（元/杯）= 商家固定单杯分成 */
  makingFeePerCup: number | null
  /** 供应链供货服务费（履约费，元/杯）：供应链物料供价 = BOM 物料成本 + 本值 × 杯数 */
  supplyServiceFeePerCup: number | null
  /** 收付通分账比例上限（0~1） */
  profitShareRatioCap: number | null
  /** 商家履约保证金额度（元） */
  depositRequiredAmount: number | null
  /** 商家保证金补缴阈值（元） */
  depositLowThreshold: number | null
  /** 结算/提现跑批日（周几，如 FRIDAY） */
  settlementWeekday: string | null
  /** 单笔最低支付（分） */
  minPaymentCent: number | null
  updatedAt: string | null
}

export interface UpdateSystemSettingsRequest {
  serviceRadiusMeters?: number
  dosMeltdownThreshold?: number
  dosWarningThreshold?: number
  storeOrderCapacity?: number
  uuDispatchTimeoutMinutes?: number
  uuDriverCancelThreshold?: number
  // ===== 资金流分账模型（Model A）新增配置 =====
  makingFeePerCup?: number
  supplyServiceFeePerCup?: number
  profitShareRatioCap?: number
  depositRequiredAmount?: number
  depositLowThreshold?: number
  settlementWeekday?: string
  minPaymentCent?: number
}

const systemSettingsKey = ['settings', 'system'] as const

export function useSystemSettings() {
  return useQuery<SystemSettingsResponse>({
    queryKey: systemSettingsKey,
    queryFn: () => request.get('/settings'),
    staleTime: 30_000,
  })
}

export function useUpdateSystemSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateSystemSettingsRequest) =>
      request.put<SystemSettingsResponse>('/settings', body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: systemSettingsKey }),
  })
}
