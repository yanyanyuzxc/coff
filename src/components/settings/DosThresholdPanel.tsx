import { useState, useEffect } from 'react'
import { AlertTriangle, Loader2, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useSystemSettings, useUpdateSystemSettings } from '@/hooks/use-settings'

const MIN = 0.1
const MAX = 30

export function DosThresholdPanel() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const isPending = updateMutation.isPending

  const [meltdown, setMeltdown] = useState('')
  const [warning, setWarning] = useState('')

  useEffect(() => {
    if (data) {
      setMeltdown(String(data.dosMeltdownThreshold ?? ''))
      setWarning(String(data.dosWarningThreshold ?? ''))
    }
  }, [data])

  const validate = (): boolean => {
    const m = parseFloat(meltdown)
    const w = parseFloat(warning)
    if (isNaN(m) || m < MIN || m > MAX) {
      toast.error(`熔断阈值须在 ${MIN} ~ ${MAX} 之间`)
      return false
    }
    if (isNaN(w) || w < MIN || w > MAX) {
      toast.error(`预警阈值须在 ${MIN} ~ ${MAX} 之间`)
      return false
    }
    if (m >= w) {
      toast.error('熔断阈值必须小于预警阈值')
      return false
    }
    return true
  }

  const handleSave = () => {
    if (!validate()) return
    updateMutation.mutate(
      {
        dosMeltdownThreshold: parseFloat(meltdown),
        dosWarningThreshold: parseFloat(warning),
      },
      {
        onSuccess: () => toast.success('DoS 阈值已更新'),
        onError: (e: Error) => toast.error(e.message || '保存失败'),
      }
    )
  }

  return (
    <div className="flex flex-col gap-6 h-full overflow-auto">
      <div>
        <h2 className="text-sm font-semibold text-foreground">DoS 阈值设置</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          配置供应链库存可供天数（Days of Supply）的预警与熔断阈值，影响供应链看板状态颜色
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
            {/* 熔断阈值 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-red-500/10 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  熔断阈值（天）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={MIN}
                    max={MAX}
                    step={0.1}
                    value={meltdown}
                    onChange={(e) => setMeltdown(e.target.value)}
                    disabled={isPending}
                    placeholder={data?.dosMeltdownThreshold != null ? String(data.dosMeltdownThreshold) : ''}
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    天
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  库存可供天数低于此值 → <span className="text-red-500 font-medium">红色熔断</span>，表示即将断货
                </p>
              </div>
            </div>

            {/* 预警阈值 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-yellow-500/10 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs text-muted-foreground mb-1.5 block">
                  预警阈值（天）
                </label>
                <div className="relative w-48">
                  <Input
                    type="number"
                    min={MIN}
                    max={MAX}
                    step={0.1}
                    value={warning}
                    onChange={(e) => setWarning(e.target.value)}
                    disabled={isPending}
                    placeholder={data?.dosWarningThreshold != null ? String(data.dosWarningThreshold) : ''}
                    className="h-8 text-sm font-mono pr-10 bg-background border-border focus-visible:ring-primary/50"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                    天
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  库存可供天数低于此值 → <span className="text-yellow-500 font-medium">黄色预警</span>，提醒尽快补货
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
                {isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                ) : null}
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
                取值范围 {MIN} ~ {MAX} 天。熔断阈值必须小于预警阈值（如：熔断 2 天 &lt; 预警 4 天）。修改后即时生效。
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
