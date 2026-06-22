import { useState, useEffect } from 'react'
import { MapPin, Loader2, Check, Pencil, X, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { useSystemSettings, useUpdateSystemSettings } from '@/hooks/use-settings'

// 将米转换为可读字符串（< 1000m 显示 m，否则显示 km）
function formatRadius(meters: number): string {
  if (meters < 1000) return `${meters} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export function ServiceRadiusPanel() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()
  const isPending = updateMutation.isPending

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  // 当数据加载完成时初始化草稿值
  useEffect(() => {
    if (data?.serviceRadiusMeters != null) {
      setDraft(String(data.serviceRadiusMeters))
    }
  }, [data?.serviceRadiusMeters])

  const enterEdit = () => {
    setDraft(data?.serviceRadiusMeters != null ? String(data.serviceRadiusMeters) : '')
    setEditing(true)
  }

  const cancelEdit = () => setEditing(false)

  const commitEdit = () => {
    const val = parseInt(draft, 10)
    if (isNaN(val) || val < 100 || val > 100000) {
      toast.error('服务距离须在 100 ~ 100,000 米之间')
      return
    }
    updateMutation.mutate(
      { serviceRadiusMeters: val },
      {
        onSuccess: () => {
          setEditing(false)
          toast.success('服务距离已更新')
        },
        onError: (e: Error) => toast.error(e.message || '保存失败'),
      }
    )
  }

  return (
    <div className="flex flex-col gap-6 h-full overflow-auto">
      {/* 面板头 */}
      <div>
        <h2 className="text-sm font-semibold text-foreground">服务距离设置</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          设置平台对消费者的最大配送/接单服务半径，影响门店可触达范围
        </p>
      </div>

      {/* 配置卡片 */}
      <div className="rounded-lg border border-border bg-card p-6 max-w-xl">
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            加载中...
          </div>
        ) : (
          <div className="space-y-5">
            {/* 当前值展示 / 编辑区 */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                <MapPin className="w-4 h-4 text-primary" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-xs text-muted-foreground mb-1.5">服务半径</div>

                {editing ? (
                  <div className="flex items-center gap-2">
                    <div className="relative w-48">
                      <Input
                        type="number"
                        min={100}
                        max={100000}
                        step={100}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit()
                          if (e.key === 'Escape') cancelEdit()
                        }}
                        disabled={isPending}
                        placeholder="100 ~ 100000"
                        className="h-8 text-sm font-mono pr-10 bg-background border-primary/60 focus-visible:ring-primary/50"
                        autoFocus
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                        m
                      </span>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                      onClick={commitEdit}
                      disabled={isPending}
                    >
                      {isPending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary"
                      onClick={cancelEdit}
                      disabled={isPending}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'text-2xl font-mono font-semibold tabular-nums',
                        data?.serviceRadiusMeters != null ? 'text-primary' : 'text-muted-foreground'
                      )}
                    >
                      {data?.serviceRadiusMeters != null
                        ? formatRadius(data.serviceRadiusMeters)
                        : '—'}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-secondary"
                      onClick={enterEdit}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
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
                取值范围 100 ~ 100,000 米（0.1 km ~ 100 km）。修改后即时生效，建议根据城市覆盖区域合理设定。
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
