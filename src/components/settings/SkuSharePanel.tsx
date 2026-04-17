import { useState, useRef } from 'react'
import { Search, AlertCircle, Loader2, Pencil, Check, X, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { useSkuShareConfigs, useUpsertSkuShareConfig, useAllProducts } from '@/hooks/use-settings'
import { DeleteShareConfigDialog } from './DeleteShareConfigDialog'
import type { SkuShareConfigResponse } from '@/types/api'

const MODE_LABELS: Record<string, string> = {
  RATE: '按比例',
  FIXED_AMOUNT: '固定金额',
}

function formatShareValue(item: SkuShareConfigResponse): string {
  if (!item.shareMode) return '—'
  if (item.shareMode === 'RATE') {
    return `${((item.shareRate ?? 0) * 100).toFixed(1)}%`
  }
  return `¥${(item.shareAmount ?? 0).toFixed(2)}`
}

export function SkuSharePanel() {
  const [keyword, setKeyword] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftMode, setDraftMode] = useState<'RATE' | 'FIXED_AMOUNT'>('RATE')
  const [draftValue, setDraftValue] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useSkuShareConfigs(keyword)
  const items = data?.items ?? []
  const { data: allProducts = [] } = useAllProducts()

  // 过滤出尚未配置分成的产品
  const configuredIds = new Set(items.map((i) => i.productId))
  const unConfiguredProducts = allProducts.filter((p) => p.isActive && !configuredIds.has(p.id))

  const upsertMutation = useUpsertSkuShareConfig()
  const isPending = upsertMutation.isPending

  const handleAddProduct = (productId: string, productName: string) => {
    upsertMutation.mutate(
      { productId, shareMode: 'RATE', shareRate: 0 },
      {
        onSuccess: () => {
          setAddOpen(false)
          toast.success(`已添加「${productName}」，请设置分成值`)
        },
        onError: (e: Error) => toast.error(e.message || '添加失败'),
      }
    )
  }

  const enterEdit = (item: SkuShareConfigResponse) => {
    const mode = (item.shareMode as 'RATE' | 'FIXED_AMOUNT') || 'RATE'
    setEditingId(item.productId ?? null)
    setDraftMode(mode)
    if (mode === 'RATE') {
      const pct = (item.shareRate ?? 0) * 100
      setDraftValue(pct === 0 ? '' : String(pct))
    } else {
      const amt = item.shareAmount ?? 0
      setDraftValue(amt === 0 ? '' : String(amt))
    }
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  const commitEdit = (productId: string) => {
    const num = parseFloat(draftValue)
    if (isNaN(num) || num < 0) {
      toast.error('请输入有效的正数')
      return
    }
    if (draftMode === 'RATE' && num > 100) {
      toast.error('比例分成须在 0~100 之间')
      return
    }

    const body =
      draftMode === 'RATE'
        ? { shareMode: 'RATE' as const, shareRate: num / 100 }
        : { shareMode: 'FIXED_AMOUNT' as const, shareAmount: num }

    upsertMutation.mutate(
      { productId, ...body },
      {
        onSuccess: () => {
          setEditingId(null)
          toast.success('分成配置已保存')
        },
        onError: (e: Error) => toast.error(e.message || '保存失败'),
      }
    )
  }

  const cancelEdit = () => setEditingId(null)

  return (
    <div className="flex flex-col h-full gap-4">
      {/* 面板头 */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-foreground">SKU 分成配置</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            配置各产品的商家分成方式，未配置 SKU 默认分成为 0
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="搜索产品名称..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="pl-9 h-9 bg-background border-border text-sm"
            />
          </div>
          <Popover open={addOpen} onOpenChange={setAddOpen}>
            <PopoverTrigger asChild>
              <Button size="sm" className="gap-1.5" disabled={isPending}>
                <Plus className="w-4 h-4" />
                添加 SKU
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-0 bg-[#0a0a0a] border-[#333]" align="end">
              <Command className="bg-transparent">
                <CommandInput placeholder="搜索产品名称..." className="border-b border-[#333]" />
                <CommandList>
                  <CommandEmpty className="py-4 text-center text-sm text-muted-foreground">
                    {unConfiguredProducts.length === 0 ? '全部产品已配置' : '未找到匹配产品'}
                  </CommandEmpty>
                  <CommandGroup>
                    {unConfiguredProducts.map((p) => (
                      <CommandItem
                        key={p.id}
                        value={p.name}
                        onSelect={() => handleAddProduct(p.id, p.name)}
                        className="cursor-pointer text-foreground hover:bg-[#1a1a1a] flex justify-between"
                      >
                        <span>{p.name}</span>
                        <span className="text-muted-foreground text-xs font-mono">¥{p.price.toFixed(2)}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* 表格 */}
      <div className="rounded-lg border border-border bg-card overflow-hidden flex-1 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>产品名称</TableHead>
              <TableHead className="text-right">单价</TableHead>
              <TableHead className="text-center w-36">分成模式</TableHead>
              <TableHead className="text-center w-36">分成值</TableHead>
              <TableHead className="text-right">最后更新</TableHead>
              {/* 操作列：编辑态时显示保存/取消，否则显示编辑/删除 */}
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12">
                  <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
                </TableCell>
              </TableRow>
            )}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                  暂无数据
                </TableCell>
              </TableRow>
            )}
            {items.map((item) => {
              const isEditing = editingId === item.productId
              const hasConfig = !!item.shareMode

              return (
                <TableRow
                  key={item.productId}
                  className={cn(
                    'border-border group',
                    isEditing && 'bg-primary/5'
                  )}
                >
                  {/* 产品名称 */}
                  <TableCell className="font-medium text-sm">{item.productName}</TableCell>

                  {/* 单价 */}
                  <TableCell className="text-right font-mono text-muted-foreground text-sm">
                    ¥{(item.price ?? 0).toFixed(2)}
                  </TableCell>

                  {/* 分成模式 */}
                  <TableCell className="text-center">
                    {isEditing ? (
                      <Select
                        value={draftMode}
                        onValueChange={(v) => {
                          setDraftMode(v as 'RATE' | 'FIXED_AMOUNT')
                          setDraftValue('')
                        }}
                        disabled={isPending}
                      >
                        <SelectTrigger className="h-7 text-xs w-30 mx-auto bg-background border-primary/60">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="RATE">按比例</SelectItem>
                          <SelectItem value="FIXED_AMOUNT">固定金额</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {item.shareMode ? MODE_LABELS[item.shareMode] ?? item.shareMode : '—'}
                      </span>
                    )}
                  </TableCell>

                  {/* 分成值 */}
                  <TableCell className="text-center">
                    {isEditing ? (
                      <div className="relative w-28 mx-auto">
                        <Input
                          ref={inputRef}
                          type="number"
                          min={0}
                          max={draftMode === 'RATE' ? 100 : undefined}
                          step={draftMode === 'RATE' ? 0.1 : 0.01}
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(item.productId!)
                            if (e.key === 'Escape') cancelEdit()
                          }}
                          disabled={isPending}
                          placeholder={draftMode === 'RATE' ? '0~100' : '金额'}
                          className="h-7 text-sm font-mono pr-8 bg-background border-primary/60 focus-visible:ring-primary/50"
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                          {draftMode === 'RATE' ? '%' : '元'}
                        </span>
                      </div>
                    ) : (
                      <span
                        className={cn(
                          'font-mono text-sm',
                          hasConfig ? 'text-primary font-semibold' : 'text-muted-foreground italic'
                        )}
                      >
                        {hasConfig ? (
                          formatShareValue(item)
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            未设置
                          </span>
                        )}
                      </span>
                    )}
                  </TableCell>

                  {/* 最后更新 */}
                  <TableCell className="text-right text-xs text-muted-foreground font-mono">
                    {item.updatedAt
                      ? new Date(item.updatedAt).toLocaleString('zh-CN', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </TableCell>

                  {/* 操作列 */}
                  <TableCell>
                    {isEditing ? (
                      /* 编辑态：保存 + 取消 */
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-primary hover:text-primary hover:bg-primary/10"
                          onClick={() => commitEdit(item.productId!)}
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
                          className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-secondary"
                          onClick={cancelEdit}
                          disabled={isPending}
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      /* 普通态：编辑 + 删除（hover 显示） */
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground hover:bg-secondary"
                          onClick={() => enterEdit(item)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {hasConfig && (
                          <DeleteShareConfigDialog
                            productId={item.productId ?? ''}
                            productName={item.productName ?? ''}
                          />
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
