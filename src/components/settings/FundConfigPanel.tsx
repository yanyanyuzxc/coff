import { useState, useEffect } from 'react'
import { Loader2, Info, Coffee, Truck, Percent, ShieldCheck, CalendarClock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  useSystemSettings,
  useUpdateSystemSettings,
  type UpdateSystemSettingsRequest,
} from '@/hooks/use-settings'

// 结算/提现跑批日（周几）选项，与后端 settlement_weekday 取值一致（大写英文）
const WEEKDAY_OPTIONS = [
  { value: 'MONDAY', label: '周一' },
  { value: 'TUESDAY', label: '周二' },
  { value: 'WEDNESDAY', label: '周三' },
  { value: 'THURSDAY', label: '周四' },
  { value: 'FRIDAY', label: '周五' },
  { value: 'SATURDAY', label: '周六' },
  { value: 'SUNDAY', label: '周日' },
] as const

export function FundConfigPanel() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const isPending = updateMutation.isPending

  const [makingFee, setMakingFee] = useState('')
  const [supplyServiceFee, setSupplyServiceFee] = useState('')
  const [ratioCap, setRatioCap] = useState('') // 百分比展示（0~100），提交时 /100 转 0~1
  const [depositRequired, setDepositRequired] = useState('')
  const [depositLow, setDepositLow] = useState('')
  const [weekday, setWeekday] = useState('FRIDAY')

  useEffect(() => {
    if (data) {
      setMakingFee(data.makingFeePerCup != null ? String(data.makingFeePerCup) : '')
      setSupplyServiceFee(
        data.supplyServiceFeePerCup != null ? String(data.supplyServiceFeePerCup) : '',
      )
      setRatioCap(
        data.profitShareRatioCap != null
          ? String(Math.round(data.profitShareRatioCap * 1000) / 10)
          : '',
      )
      setDepositRequired(data.depositRequiredAmount != null ? String(data.depositRequiredAmount) : '')
      setDepositLow(data.depositLowThreshold != null ? String(data.depositLowThreshold) : '')
      setWeekday(data.settlementWeekday ?? 'FRIDAY')
    }
  }, [data])

  const validate = (): boolean => {
    const fee = parseFloat(makingFee)
    if (isNaN(fee) || fee < 0 || fee > 1000) {
      toast.error('单杯制作费须在 0 ~ 1000 元之间')
      return false
    }
    const supplyFee = parseFloat(supplyServiceFee)
    if (isNaN(supplyFee) || supplyFee < 0 || supplyFee > 1000) {
      toast.error('供货服务费须在 0 ~ 1000 元之间')
      return false
    }
    const cap = parseFloat(ratioCap)
    if (isNaN(cap) || cap < 0 || cap > 100) {
      toast.error('分账比例上限须在 0 ~ 100% 之间')
      return false
    }
    const req = parseFloat(depositRequired)
    if (isNaN(req) || req < 0 || req > 100000) {
      toast.error('保证金额度须在 0 ~ 100000 元之间')
      return false
    }
    const low = parseFloat(depositLow)
    if (isNaN(low) || low < 0 || low > 100000) {
      toast.error('保证金补缴阈值须在 0 ~ 100000 元之间')
      return false
    }
    if (low > req) {
      toast.error('补缴阈值不应大于保证金额度')
      return false
    }
    if (!weekday) {
      toast.error('请选择结算/提现跑批日')
      return false
    }
    return true
  }

  const handleSave = () => {
    if (!validate()) return
    // serviceRadiusMeters 为后端 @NotNull 字段，PUT 时必须回带当前值（不修改）
    const body: UpdateSystemSettingsRequest = {
      serviceRadiusMeters: data?.serviceRadiusMeters ?? 20000,
      makingFeePerCup: parseFloat(makingFee),
      supplyServiceFeePerCup: parseFloat(supplyServiceFee),
      profitShareRatioCap: Math.round((parseFloat(ratioCap) / 100) * 10000) / 10000,
      depositRequiredAmount: parseFloat(depositRequired),
      depositLowThreshold: parseFloat(depositLow),
      settlementWeekday: weekday,
    }
    updateMutation.mutate(body, {
      onSuccess: () => toast.success('资金分账配置已更新'),
      onError: (e: Error) => toast.error(e.message || '保存失败'),
    })
  }

  return (
    <div className="flex flex-col gap-6 h-full overflow-auto">
      <div>
        <h2 className="text-sm font-semibold text-foreground">资金分账配置</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          维护分账模型核心参数：单杯制作费=商家固定分成；供货服务费=供应链每杯履约费（计入物料供价）；分账比例上限须与微信收付通侧授予值一致；保证金参数控制商家履约押金与补缴提醒
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 max-w-xl">
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            加载中...
          </div>
        ) : (
          <div className="space-y-5">
            {/* 单杯制作费 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                <Coffee className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  单杯制作费（商家固定分成）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={0}
                    max={1000}
                    step={0.5}
                    value={makingFee}
                    onChange={(e) => setMakingFee(e.target.value)}
                    disabled={isPending}
                    placeholder="5.00"
                    className="h-8 text-sm font-mono pr-12 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    元/杯
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  商家分成 = 杯数 × 本值（统一口径，分账时解冻归商家）
                </p>
              </div>
            </div>

            {/* 供货服务费（履约费） */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-orange-500/10 flex items-center justify-center">
                <Truck className="w-4 h-4 text-orange-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  供货服务费（履约费）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={0}
                    max={1000}
                    step={0.1}
                    value={supplyServiceFee}
                    onChange={(e) => setSupplyServiceFee(e.target.value)}
                    disabled={isPending}
                    placeholder="0.30"
                    className="h-8 text-sm font-mono pr-12 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    元/杯
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  供应链物料供价 = BOM 物料成本 + 本值 × 杯数（分账给供应链）
                </p>
              </div>
            </div>

            {/* 分账比例上限 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-violet-500/10 flex items-center justify-center">
                <Percent className="w-4 h-4 text-violet-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  分账比例上限
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={ratioCap}
                    onChange={(e) => setRatioCap(e.target.value)}
                    disabled={isPending}
                    placeholder="30"
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    %
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  须与微信收付通侧授予的分账比例一致，默认 30%（甲方安排官方提额后填授予值）
                </p>
              </div>
            </div>

            {/* 保证金额度 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-emerald-500/10 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  保证金额度
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={0}
                    max={100000}
                    step={100}
                    value={depositRequired}
                    onChange={(e) => setDepositRequired(e.target.value)}
                    disabled={isPending}
                    placeholder="2000"
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    元
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  商家应缴履约保证金额度，余额达此值判定为充足
                </p>
              </div>
            </div>

            {/* 保证金补缴阈值 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-amber-500/10 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  保证金补缴阈值
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={0}
                    max={100000}
                    step={100}
                    value={depositLow}
                    onChange={(e) => setDepositLow(e.target.value)}
                    disabled={isPending}
                    placeholder="500"
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    元
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  保证金余额低于此值时提醒商家补缴
                </p>
              </div>
            </div>

            {/* 结算/提现跑批日 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-sky-500/10 flex items-center justify-center">
                <CalendarClock className="w-4 h-4 text-sky-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  结算/提现跑批日
                </label>
                <Select value={weekday} onValueChange={setWeekday} disabled={isPending}>
                  <SelectTrigger className="h-8 text-sm w-48 bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEKDAY_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1.5">
                  平台批量代各方预约提现的固定跑批日（默认周五）
                </p>
              </div>
            </div>

            {/* 保存按钮 */}
            <div className="pt-2">
              <Button size="sm" onClick={handleSave} disabled={isPending} className="min-w-[80px]">
                {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                保存
              </Button>
            </div>

            {/* 最后更新时间 */}
            {data?.updatedAt && (
              <div className="text-xs text-muted-foreground font-mono border-t border-border pt-4">
                最后更新：
                {new Date(data.updatedAt).toLocaleString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            )}

            {/* 说明 */}
            <div className="flex items-start gap-2 rounded-md bg-secondary/50 border border-border px-3 py-2.5 text-xs text-muted-foreground">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span>
                单杯制作费即商家分成，勿在分账中重复计；分账比例上限仅作校验口，须经微信收付通侧提额；保证金为纯记账台账（扣减不搬动真实资金）。
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
