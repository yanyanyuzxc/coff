import { useState, useEffect } from 'react'
import { Loader2, Info, Clock, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useSystemSettings, useUpdateSystemSettings } from '@/hooks/use-settings'

const TIMEOUT_MIN = 5
const TIMEOUT_MAX = 240
const CANCEL_MIN = 1
const CANCEL_MAX = 20

export function UuEscalationPanel() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const isPending = updateMutation.isPending

  const [timeoutMin, setTimeoutMin] = useState('')
  const [cancelThreshold, setCancelThreshold] = useState('')

  useEffect(() => {
    if (data) {
      setTimeoutMin(String(data.uuDispatchTimeoutMinutes ?? 30))
      setCancelThreshold(String(data.uuDriverCancelThreshold ?? 3))
    }
  }, [data])

  const validate = (): boolean => {
    const t = parseInt(timeoutMin, 10)
    const c = parseInt(cancelThreshold, 10)
    if (isNaN(t) || t < TIMEOUT_MIN || t > TIMEOUT_MAX) {
      toast.error(`派单超时阈值须在 ${TIMEOUT_MIN} ~ ${TIMEOUT_MAX} 分钟之间`)
      return false
    }
    if (isNaN(c) || c < CANCEL_MIN || c > CANCEL_MAX) {
      toast.error(`跑男取消阈值须在 ${CANCEL_MIN} ~ ${CANCEL_MAX} 次之间`)
      return false
    }
    return true
  }

  const handleSave = () => {
    if (!validate()) return
    updateMutation.mutate(
      {
        uuDispatchTimeoutMinutes: parseInt(timeoutMin, 10),
        uuDriverCancelThreshold: parseInt(cancelThreshold, 10),
      },
      {
        onSuccess: () => toast.success('UU 配送异常阈值已更新'),
        onError: (e: Error) => toast.error(e.message || '保存失败'),
      },
    )
  }

  return (
    <div className="flex flex-col gap-6 h-full overflow-auto">
      <div>
        <h2 className="text-sm font-semibold text-foreground">UU 配送异常阈值</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          兜底 UU 跑腿派单异常场景：满足条件时订单升级人工客服，由总台预警面板提示介入（订单状态不会被自动更改）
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
            {/* 派单超时阈值 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-orange-500/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  派单超时阈值（分钟）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={TIMEOUT_MIN}
                    max={TIMEOUT_MAX}
                    step={1}
                    value={timeoutMin}
                    onChange={(e) => setTimeoutMin(e.target.value)}
                    disabled={isPending}
                    placeholder="30"
                    className="h-8 text-sm font-mono pr-12 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    分钟
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  商家出餐后超过此分钟数仍无骑手接单 → 订单升级人工客服
                </p>
              </div>
            </div>

            {/* 跑男取消阈值 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-red-500/10 flex items-center justify-center">
                <RotateCcw className="w-4 h-4 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  跑男反复取消阈值（次）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={CANCEL_MIN}
                    max={CANCEL_MAX}
                    step={1}
                    value={cancelThreshold}
                    onChange={(e) => setCancelThreshold(e.target.value)}
                    disabled={isPending}
                    placeholder="3"
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    次
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  同一订单跑男取消累计达此次数 → 订单升级人工客服
                </p>
              </div>
            </div>

            {/* 保存按钮 */}
            <div className="pt-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isPending}
                className="min-w-[80px]"
              >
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
                派单超时取值 {TIMEOUT_MIN} ~ {TIMEOUT_MAX} 分钟，默认 30；跑男取消阈值取值 {CANCEL_MIN} ~ {CANCEL_MAX} 次，默认 3。
                触发后订单仅打标，状态不变，由人工客服决定退款 / 补偿。
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
