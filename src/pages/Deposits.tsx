import { useMemo, useState } from 'react'
import { Wallet, Search, Loader2, AlertTriangle, ShieldCheck, ShieldX } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import { Button } from '@/components/ui/button'
import { useStores, type StoreData } from '@/hooks/use-stores'
import {
  useDeposit,
  useDepositTxns,
  type DepositStatus,
  type DepositTxnType,
} from '@/hooks/use-deposits'
import { DeductDepositDialog } from '@/components/deposits/DeductDepositDialog'
import { RefundDepositDialog } from '@/components/deposits/RefundDepositDialog'

const STATUS_META: Record<DepositStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string }> = {
  SUFFICIENT: { label: '充足', variant: 'outline', className: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10' },
  INSUFFICIENT: { label: '不足', variant: 'outline', className: 'border-amber-500/40 text-amber-400 bg-amber-500/10' },
  REFUNDED: { label: '已退还', variant: 'secondary' },
}

const TXN_TYPE_META: Record<DepositTxnType, { label: string; className: string }> = {
  PAY: { label: '缴纳', className: 'text-emerald-400' },
  REFILL: { label: '补缴', className: 'text-sky-400' },
  DEDUCT: { label: '赔偿扣减', className: 'text-destructive' },
  REFUND: { label: '退还', className: 'text-muted-foreground' },
}

const TYPE_FILTER_OPTIONS = [
  { value: 'ALL', label: '全部类型' },
  { value: 'PAY', label: '缴纳' },
  { value: 'REFILL', label: '补缴' },
  { value: 'DEDUCT', label: '赔偿扣减' },
  { value: 'REFUND', label: '退还' },
] as const

function fmtDateTime(s: string | null): string {
  if (!s) return '—'
  return new Date(s).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Deposits() {
  const { stores, loading: storesLoading } = useStores()
  const [keyword, setKeyword] = useState('')
  const [selectedId, setSelectedId] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const filteredStores = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return stores
    return stores.filter((s) => s.name.includes(keyword) || s.id.toLowerCase().includes(kw))
  }, [stores, keyword])

  const selectedStore: StoreData | undefined = stores.find((s) => s.id === selectedId)

  const { data: deposit, isLoading: depositLoading } = useDeposit(selectedId || undefined)
  const { data: txnData, isLoading: txnLoading } = useDepositTxns(
    selectedId || undefined,
    typeFilter === 'ALL' ? undefined : typeFilter,
    page,
    pageSize,
  )

  const handleSelect = (id: string) => {
    setSelectedId(id)
    setTypeFilter('ALL')
    setPage(1)
  }

  const totalTxn = txnData?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(totalTxn / pageSize))

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* 页头 */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <Wallet className="w-5 h-5 text-primary" />
        <h1 className="text-lg font-semibold text-foreground">保证金台账</h1>
        <span className="text-xs text-muted-foreground">商家履约保证金余额 / 扣减记录 / 退还审批</span>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* 左侧：商家列表 */}
        <div className="w-64 flex-shrink-0 flex flex-col rounded-lg border border-border bg-card overflow-hidden">
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="搜索商家名称 / ID…"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="pl-9 h-9 bg-background border-border text-sm"
              />
            </div>
          </div>
          <div className="flex-1 overflow-auto p-1.5 space-y-0.5">
            {storesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : filteredStores.length === 0 ? (
              <div className="text-center text-muted-foreground text-sm py-12">无匹配商家</div>
            ) : (
              filteredStores.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSelect(s.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-md text-sm transition-all duration-150',
                    selectedId === s.id
                      ? 'bg-primary/15 text-primary font-medium'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  <div className="truncate">{s.name}</div>
                  <div className="text-[10px] font-mono opacity-60 truncate">{s.id}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* 右侧：台账详情 + 流水 */}
        <div className="flex-1 flex flex-col gap-4 overflow-auto">
          {!selectedId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
              <Wallet className="w-10 h-10 opacity-40" />
              <span className="text-sm">从左侧选择一个商家查看保证金台账</span>
            </div>
          ) : (
            <>
              {/* 台账概览卡 */}
              <div className="rounded-lg border border-border bg-card p-5">
                {depositLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    加载中...
                  </div>
                ) : deposit ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-foreground truncate max-w-full" title={selectedStore?.name ?? selectedId}>
                            {selectedStore?.name ?? selectedId}
                          </h2>
                          <Badge
                            variant={STATUS_META[deposit.status].variant}
                            className={STATUS_META[deposit.status].className}
                          >
                            {deposit.status === 'SUFFICIENT' && <ShieldCheck className="w-3 h-3 mr-1" />}
                            {deposit.status === 'INSUFFICIENT' && <ShieldX className="w-3 h-3 mr-1" />}
                            {STATUS_META[deposit.status].label}
                          </Badge>
                          {deposit.needRefill && deposit.status !== 'REFUNDED' && (
                            <Badge variant="outline" className="border-amber-500/40 text-amber-400 bg-amber-500/10">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              低于补缴阈值
                            </Badge>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground mt-1">{deposit.merchantId}</div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <DeductDepositDialog
                          merchantId={deposit.merchantId}
                          merchantName={selectedStore?.name ?? deposit.merchantId}
                          disabled={deposit.status === 'REFUNDED'}
                        />
                        <RefundDepositDialog
                          merchantId={deposit.merchantId}
                          merchantName={selectedStore?.name ?? deposit.merchantId}
                          balance={deposit.balance}
                          hasDebt={deposit.balance < 0}
                          disabled={deposit.status === 'REFUNDED'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <MetricCell
                        label="当前余额"
                        value={`¥${deposit.balance.toFixed(2)}`}
                        emphasize
                        negative={deposit.balance < 0}
                      />
                      <MetricCell label="应缴额度" value={`¥${deposit.requiredAmount.toFixed(2)}`} />
                      <MetricCell label="补缴阈值" value={`¥${deposit.lowThreshold.toFixed(2)}`} />
                      <MetricCell
                        label="差额（待补缴）"
                        value={`¥${deposit.shortfall.toFixed(2)}`}
                        negative={deposit.shortfall > 0}
                      />
                    </div>

                    {deposit.updatedAt && (
                      <div className="text-xs text-muted-foreground font-mono border-t border-border pt-3">
                        最后更新：{fmtDateTime(deposit.updatedAt)}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">暂无台账数据</div>
                )}
              </div>

              {/* 流水 */}
              <div className="rounded-lg border border-border bg-card flex flex-col overflow-hidden flex-1 min-h-[240px]">
                <div className="flex items-center justify-between p-3 border-b border-border flex-shrink-0">
                  <h3 className="text-sm font-semibold text-foreground">保证金流水</h3>
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => {
                      setTypeFilter(v)
                      setPage(1)
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs w-32 bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TYPE_FILTER_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex-1 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="w-28">类型</TableHead>
                        <TableHead className="text-right w-32">金额</TableHead>
                        <TableHead>备注</TableHead>
                        <TableHead className="w-40">关联客诉/微信单</TableHead>
                        <TableHead className="text-right w-36">时间</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {txnLoading && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-12">
                            <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
                          </TableCell>
                        </TableRow>
                      )}
                      {!txnLoading && (txnData?.items.length ?? 0) === 0 && (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-12">
                            暂无流水
                          </TableCell>
                        </TableRow>
                      )}
                      {txnData?.items.map((t) => {
                        const meta = TXN_TYPE_META[t.type] ?? { label: t.type, className: 'text-foreground' }
                        const positive = t.amount >= 0
                        return (
                          <TableRow key={t.id} className="border-border">
                            <TableCell>
                              <span className={cn('text-xs font-medium', meta.className)}>{meta.label}</span>
                            </TableCell>
                            <TableCell
                              className={cn(
                                'text-right font-mono text-sm',
                                positive ? 'text-emerald-400' : 'text-destructive',
                              )}
                            >
                              {positive ? '+' : ''}
                              {t.amount.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-[260px] truncate">
                              {t.remark ?? '—'}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-muted-foreground truncate max-w-[160px]">
                              {t.relatedPenaltyId ?? t.wxTransactionId ?? '—'}
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground font-mono">
                              {fmtDateTime(t.createdAt)}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* 分页 */}
                {totalTxn > pageSize && (
                  <div className="flex items-center justify-between p-3 border-t border-border flex-shrink-0 text-xs text-muted-foreground">
                    <span>
                      共 {totalTxn} 条，第 {page} / {totalPages} 页
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        上一页
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      >
                        下一页
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function MetricCell({
  label,
  value,
  emphasize,
  negative,
}: {
  label: string
  value: string
  emphasize?: boolean
  negative?: boolean
}) {
  return (
    <div className="rounded-md border border-border bg-background px-3 py-2.5 min-w-0">
      <div className="text-[11px] text-muted-foreground mb-1 truncate">{label}</div>
      <div
        className={cn(
          'font-mono tabular-nums truncate',
          emphasize ? 'text-lg sm:text-xl font-semibold' : 'text-base',
          negative ? 'text-destructive' : emphasize ? 'text-primary' : 'text-foreground',
        )}
        title={value}
      >
        {value}
      </div>
    </div>
  )
}
