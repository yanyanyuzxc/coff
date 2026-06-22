import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Receipt, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useCompensations,
  useWaiveCompensation,
  type Compensation,
  type CompensationStatus,
} from "@/hooks/use-compensations";
import { useStores } from "@/hooks/use-stores";

const STATUS_MAP: Record<CompensationStatus, { label: string; cls: string }> = {
  pending: { label: "待结算", cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  settled: { label: "已结算", cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  waived: { label: "已撤销", cls: "bg-muted/30 text-muted-foreground border-border" },
};

const REASON_LABELS: Record<string, string> = {
  stocktake_loss: "盘点亏损",
  damaged: "物料损坏",
  other: "其他",
};

function formatTime(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function SupplyCompensations() {
  const [merchantFilter, setMerchantFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { stores } = useStores();
  const { data, isLoading } = useCompensations({
    merchantId: merchantFilter === "all" ? undefined : merchantFilter,
    status: statusFilter === "all" ? undefined : (statusFilter as CompensationStatus),
    page,
    size: pageSize,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const storeNameById = useMemo(() => {
    const map: Record<string, string> = {};
    stores.forEach((s) => { map[s.id] = s.name; });
    return map;
  }, [stores]);

  return (
    <div className="h-full space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Receipt className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-bold text-foreground">赔偿单管理</h1>
      </div>

      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="p-3 flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">门店</span>
            <Select value={merchantFilter} onValueChange={(v) => { setMerchantFilter(v); setPage(1); }}>
              <SelectTrigger className="w-48 bg-[#0a0a0a] border-[#333]">
                <SelectValue placeholder="全部门店" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部门店</SelectItem>
                {stores.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">状态</span>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-36 bg-[#0a0a0a] border-[#333]">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="pending">待结算</SelectItem>
                <SelectItem value="settled">已结算</SelectItem>
                <SelectItem value="waived">已撤销</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">
            共 <span className="font-mono text-foreground">{total}</span> 条记录
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="p-0">
          <div className="max-h-[calc(100vh-260px)] overflow-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="sticky top-0 bg-[#121212] z-10">
                <tr className="border-b border-[#333] text-muted-foreground text-xs">
                  <th className="text-left p-3">单号</th>
                  <th className="text-left p-3">门店</th>
                  <th className="text-left p-3">物料</th>
                  <th className="text-right p-3">金额</th>
                  <th className="text-center p-3">原因</th>
                  <th className="text-center p-3">状态</th>
                  <th className="text-left p-3">创建时间</th>
                  <th className="text-center p-3">操作</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="text-center text-muted-foreground py-8">加载中...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={8} className="text-center text-muted-foreground py-8">暂无赔偿单记录</td></tr>
                ) : (
                  items.map((c) => <CompensationRow key={c.id} comp={c} storeName={storeNameById[c.merchantId]} />)
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <span>第 {page} / {totalPages} 页</span>
          <Button variant="outline" size="sm" className="h-7 border-[#333]" disabled={page <= 1} onClick={() => setPage(page - 1)}>上一页</Button>
          <Button variant="outline" size="sm" className="h-7 border-[#333]" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>下一页</Button>
        </div>
      )}
    </div>
  );
}

function CompensationRow({ comp, storeName }: { comp: Compensation; storeName?: string }) {
  const waiveMutation = useWaiveCompensation();
  const status = STATUS_MAP[comp.status as CompensationStatus] ?? { label: comp.status, cls: "bg-muted text-muted-foreground border-border" };
  const reasonLabel = REASON_LABELS[comp.reason] ?? comp.reason;

  return (
    <tr className="border-b border-[#222] hover:bg-[#1a1a1a]">
      <td className="p-3 font-mono text-xs text-muted-foreground" title={comp.id}>
        {/^[0-9a-f]{8}-/i.test(comp.id) ? comp.id.slice(0, 8) + "…" : comp.id}
      </td>
      <td className="p-3 text-foreground"><div className="max-w-[180px] truncate" title={storeName ?? comp.merchantId}>{storeName ?? comp.merchantId}</div></td>
      <td className="p-3 text-muted-foreground"><div className="max-w-[180px] truncate" title={comp.materialName ?? comp.materialId}>{comp.materialName ?? comp.materialId}</div></td>
      <td className="p-3 text-right font-mono font-bold text-red-400">¥{Number(comp.compensationAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td className="p-3 text-center text-xs text-muted-foreground">{reasonLabel}</td>
      <td className="p-3 text-center">
        <Badge variant="outline" className={status.cls + " text-xs"}>{status.label}</Badge>
        {comp.status === "settled" && comp.settlementId && (
          <div className="mt-1">
            <span className="text-[10px] text-muted-foreground" title={comp.settlementId}>
              结算单 {comp.settlementId.slice(0, 8)}…
            </span>
          </div>
        )}
      </td>
      <td className="p-3 text-xs text-muted-foreground font-mono">{formatTime(comp.createdAt)}</td>
      <td className="p-3 text-center">
        {comp.status === "pending" ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="outline" className="h-7 text-xs border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10">
                <RotateCcw className="w-3 h-3 mr-1" />撤销
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle>撤销赔偿单</AlertDialogTitle>
                <AlertDialogDescription>
                  撤销后该赔偿单将不再计入下一期结算。此操作不可恢复，确认继续？
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => waiveMutation.mutate(comp.id, {
                    onSuccess: () => toast.success("赔偿单已撤销"),
                    onError: (e: Error) => toast.error(e.message || "撤销失败"),
                  })}
                >
                  确认撤销
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <span className="text-muted-foreground/40 text-xs">—</span>
        )}
      </td>
    </tr>
  );
}
