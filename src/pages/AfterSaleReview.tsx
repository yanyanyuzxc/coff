import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { AfterSaleHeader } from "@/components/after-sale/AfterSaleHeader";
import { EvidenceImages } from "@/components/after-sale/EvidenceImages";
import { AfterSaleDrawer } from "@/components/after-sale/AfterSaleDrawer";
import { ProcessAfterSaleDialog } from "@/components/after-sale/ProcessAfterSaleDialog";
import {
  useAfterSales,
  type AfterSaleListItem,
  type ClaimStatus,
} from "@/hooks/use-after-sales";

const STATUS_CLS: Record<ClaimStatus, string> = {
  pending_review: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  reissued: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  refunding: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  refunded: "bg-muted/30 text-muted-foreground border-border",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
};

function formatTime(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }) +
    " " +
    d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
  );
}

function CopyPhone({ phone }: { phone: string }) {
  const [copied, setCopied] = useState(false);
  const handle = async () => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      toast.success("手机号已复制");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("复制失败，请手动复制");
    }
  };
  return (
    <button
      type="button"
      onClick={handle}
      className="text-muted-foreground transition-colors hover:text-primary"
      title="复制手机号"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export default function AfterSaleReview() {
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | "all">("all");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [drawerTicket, setDrawerTicket] = useState<AfterSaleListItem | null>(null);
  const [processTicket, setProcessTicket] = useState<AfterSaleListItem | null>(null);

  const { data, isLoading } = useAfterSales({ status: statusFilter, page, pageSize });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="h-full space-y-4 overflow-y-auto pb-6">
      <AfterSaleHeader active="review" />

      {/* 筛选条 */}
      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="flex items-center gap-3 p-3">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">售后状态</span>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as ClaimStatus | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-40 bg-[#0a0a0a] border-[#333]">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="pending_review">待初审</SelectItem>
                <SelectItem value="reissued">已补发</SelectItem>
                <SelectItem value="refunding">退款中</SelectItem>
                <SelectItem value="refunded">已退款</SelectItem>
                <SelectItem value="rejected">已驳回</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">
            待初审{" "}
            <span className="font-mono text-primary">{data?.pendingReviewCount ?? 0}</span> 单 · 共{" "}
            <span className="font-mono text-foreground">{total}</span> 条
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="p-0">
          <div className="px-4 pt-4 text-xs text-muted-foreground">
            初审看板 · 待处理客诉单实时同步
          </div>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[1000px] text-sm">
              <thead>
                <tr className="border-b border-[#333] text-xs text-muted-foreground">
                  <th className="p-3 text-left font-normal">申请时间</th>
                  <th className="p-3 text-left font-normal">原订单号</th>
                  <th className="p-3 text-left font-normal">所属加盟门店</th>
                  <th className="p-3 text-left font-normal">用户信息</th>
                  <th className="p-3 text-left font-normal">客诉原因</th>
                  <th className="p-3 text-left font-normal">理赔餐品及数量</th>
                  <th className="p-3 text-left font-normal">用户凭证</th>
                  <th className="p-3 text-center font-normal">状态</th>
                  <th className="p-3 text-center font-normal">操作</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-muted-foreground">
                      加载中...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-muted-foreground">
                      暂无售后客诉单
                    </td>
                  </tr>
                ) : (
                  items.map((it) => (
                    <tr key={it.ticketId} className="border-b border-[#222] align-top hover:bg-[#1a1a1a]">
                      <td className="p-3 font-mono text-xs text-muted-foreground">{formatTime(it.createdAt)}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => setDrawerTicket(it)}
                          className="font-mono text-sm font-medium text-[#7F00FF] underline decoration-[#7F00FF]/60 underline-offset-2 hover:decoration-[#7F00FF]"
                        >
                          {it.orderNumber}
                        </button>
                      </td>
                      <td className="p-3 text-foreground">
                        <div className="max-w-[160px] truncate" title={it.merchantName}>
                          {it.merchantName}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-foreground">{it.userPhone}</span>
                          <CopyPhone phone={it.userPhone} />
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className="block max-w-[140px] truncate border-primary/40 bg-primary/10 text-xs text-primary"
                          title={it.reasonLabel}
                        >
                          {it.reasonLabel}
                        </Badge>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">
                        {it.items.map((ci, idx) => (
                          <div key={idx}>
                            {ci.productName} ×{ci.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="p-3">
                        <div className="max-w-[180px]">
                          <EvidenceImages images={it.evidenceImages} variant="grid" size={40} />
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <Badge variant="outline" className={STATUS_CLS[it.status] + " text-xs"}>
                          {it.statusLabel}
                        </Badge>
                      </td>
                      <td className="p-3 text-center">
                        {it.status === "pending_review" ? (
                          <Button
                            size="sm"
                            className="h-7 bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                            onClick={() => setProcessTicket(it)}
                          >
                            处理
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground/40">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <span>
            第 {page} / {totalPages} 页
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 border-[#333]"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            上一页
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 border-[#333]"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </Button>
        </div>
      )}

      {/* Drawer 全景面板 */}
      <AfterSaleDrawer
        ticketId={drawerTicket?.ticketId ?? null}
        orderNumber={drawerTicket?.orderNumber}
        open={!!drawerTicket}
        onOpenChange={(o) => !o && setDrawerTicket(null)}
      />

      {/* 处理弹窗 */}
      <ProcessAfterSaleDialog
        ticketId={processTicket?.ticketId ?? null}
        ticketNo={processTicket?.orderNumber}
        open={!!processTicket}
        onOpenChange={(o) => !o && setProcessTicket(null)}
      />
    </div>
  );
}
