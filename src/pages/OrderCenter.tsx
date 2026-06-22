import { useState, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download, Search, Loader2, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { useOrders, useOrdersSummary, useOrdersExport } from "@/hooks/use-orders";

const statusMap: Record<string, { label: string; class: string }> = {
  pending:       { label: "待支付",  class: "bg-orange-400/15 text-orange-400 border-orange-400/30" },
  paid:          { label: "已支付",  class: "bg-yellow-400/15 text-yellow-400 border-yellow-400/30" },
  making:        { label: "制作中",  class: "bg-blue-400/15 text-blue-400 border-blue-400/30" },
  ready:         { label: "待取餐",  class: "bg-cyan-400/15 text-cyan-400 border-cyan-400/30" },
  rider_assigned:{ label: "已派单",  class: "bg-indigo-400/15 text-indigo-400 border-indigo-400/30" },
  picked_up:     { label: "配送中",  class: "bg-purple-400/15 text-purple-400 border-purple-400/30" },
  delivered:     { label: "已送达",  class: "bg-success/15 text-success border-success/30" },
  completed:     { label: "已完成",  class: "bg-success/15 text-success border-success/30" },
  rated:         { label: "已评价",  class: "bg-muted/30 text-muted-foreground border-muted/30" },
  // 兼容旧状态
  delivering:    { label: "配送中",  class: "bg-purple-400/15 text-purple-400 border-purple-400/30" },
  cancelled:     { label: "已取消",  class: "bg-destructive/15 text-destructive border-destructive/30" },
};

export default function OrderCenter() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const storeId = searchParams.get("store_id");
  const storeName = searchParams.get("store_name") || "全部门店";

  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    () => { const d = new Date(); d.setDate(d.getDate() - 30); return d; }
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [statusFilter, setStatusFilter] = useState("all");
  const [keyword, setKeyword] = useState(searchParams.get("keyword") ?? "");

  const filters = {
    storeId,
    startDate: dateFrom,
    endDate: dateTo,
    status: statusFilter,
    keyword,
  };

  const { data: listData, isLoading } = useOrders(filters);
  const { data: summary } = useOrdersSummary(filters);
  const { refetch: fetchExport, isFetching: exporting } = useOrdersExport(filters);

  const orders = listData?.items ?? [];

  const filtered = useMemo(() => {
    if (!keyword) return orders;
    const kw = keyword.toLowerCase();
    return orders.filter((o) =>
      o.order_no?.toLowerCase().includes(kw) ||
      o.customer_name?.toLowerCase().includes(kw) ||
      o.customer_phone?.includes(kw)
    );
  }, [orders, keyword]);

  const handleExport = async () => {
    try {
      const result = await fetchExport();
      if (!result.data) {
        toast.error("导出失败");
        return;
      }
      const url = URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `订单明细_${storeName}_${format(new Date(), "yyyyMMdd")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("导出成功");
    } catch {
      toast.error("导出失败");
    }
  };

  return (
    <div className="h-full flex flex-col gap-2">
      {/* Header */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-base font-semibold">订单明细中心</h1>
          <p className="text-xs text-muted-foreground">{storeName}</p>
        </div>
        <div className="ml-auto">
          <Button
            size="sm"
            onClick={handleExport}
            disabled={exporting}
            className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
          >
            {exporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
            导出当前门店报表
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
        {/* Date range */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5">
              <CalendarDays className="w-3 h-3" />
              {dateFrom ? format(dateFrom, "MM/dd") : "起始"} - {dateTo ? format(dateTo, "MM/dd") : "截止"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 flex" align="start">
            <Calendar
              mode="single"
              selected={dateFrom}
              onSelect={setDateFrom}
              className="p-3 pointer-events-auto"
              classNames={{ day_today: "ring-1 ring-inset ring-muted-foreground/50 font-bold" }}
            />
            <Calendar
              mode="single"
              selected={dateTo}
              onSelect={setDateTo}
              className="p-3 pointer-events-auto border-l border-border"
              classNames={{ day_today: "ring-1 ring-inset ring-muted-foreground/50 font-bold" }}
            />
          </PopoverContent>
        </Popover>

        {/* Status filter */}
        <div className="flex flex-wrap items-center gap-1">
          {["all", "pending", "paid", "making", "ready", "rider_assigned", "picked_up", "delivered", "completed", "rated", "cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-2 py-1 text-xs rounded transition-all",
                statusFilter === s
                  ? "bg-primary/20 text-primary border border-primary/30"
                  : "text-muted-foreground hover:bg-secondary border border-transparent"
              )}
            >
              {s === "all" ? "全部" : statusMap[s]?.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative ml-auto">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索订单号/客户..."
            className="h-8 pl-7 w-48 text-xs"
          />
        </div>
      </div>

      {/* Summary bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-2 px-3 bg-card rounded border border-secondary flex-shrink-0 text-xs">
        <div>
          <span className="text-muted-foreground">共</span>
          <span className="font-mono font-bold text-foreground ml-1">{summary?.order_count ?? filtered.length}</span>
          <span className="text-muted-foreground ml-1">笔</span>
        </div>
        <div className="w-px h-4 bg-secondary" />
        <div>
          <span className="text-muted-foreground">总额</span>
          <span className="font-mono font-bold text-success ml-1">
            ¥{(summary?.total_amount_sum ?? filtered.reduce((s, o) => s + Number(o.total_amount), 0)).toLocaleString()}
          </span>
        </div>
        <div className="w-px h-4 bg-secondary" />
        <div>
          <span className="text-muted-foreground">券抵扣</span>
          <span className="font-mono font-bold text-orange-400 ml-1">
            ¥{(summary?.coupon_discount_sum ?? filtered.reduce((s, o) => s + Number(o.coupon_discount || 0), 0)).toLocaleString()}
          </span>
        </div>
        <div className="w-px h-4 bg-secondary" />
        <div>
          <span className="text-muted-foreground">豆抵扣</span>
          <span className="font-mono font-bold text-amber-400 ml-1">
            ¥{(summary?.kaka_bean_discount_sum ?? filtered.reduce((s, o) => s + Number(o.kaka_bean_discount || 0), 0)).toLocaleString()}
          </span>
        </div>
        <div className="w-px h-4 bg-secondary" />
        <div>
          <span className="text-muted-foreground">实付</span>
          <span className="font-mono font-bold text-primary ml-1">
            ¥{(summary?.paid_amount_sum ?? filtered.reduce((s, o) => s + Number(o.paid_amount || 0), 0)).toLocaleString()}
          </span>
        </div>
        <div className="w-px h-4 bg-secondary" />
        <div>
          <span className="text-muted-foreground">返豆</span>
          <span className="font-mono font-bold text-cyan-400 ml-1">
            {(summary?.bean_reward_sum ?? filtered.reduce((s, o) => s + Number(o.bean_reward || 0), 0)).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 min-h-0 overflow-auto border border-secondary rounded-lg bg-card">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin mr-2" /> 加载中...
          </div>
        ) : (
          <Table className="min-w-[1100px]">
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="text-xs w-[130px]">订单号</TableHead>
                <TableHead className="text-xs">下单时间</TableHead>
                <TableHead className="text-xs">商品</TableHead>
                <TableHead className="text-xs text-right">商品总额</TableHead>
                <TableHead className="text-xs text-right">优惠券抵扣</TableHead>
                <TableHead className="text-xs text-right">KAKA豆抵扣</TableHead>
                <TableHead className="text-xs text-right">实付金额</TableHead>
                <TableHead className="text-xs">支付方式</TableHead>
                <TableHead className="text-xs text-right">返豆</TableHead>
                <TableHead className="text-xs text-center">状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground py-12">
                    暂无订单数据
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((o) => {
                  const couponDiscount = Number(o.coupon_discount || 0);
                  const kakaBeanDiscount = Number(o.kaka_bean_discount || 0);
                  const kakaBeanCount = Number(o.kaka_bean_count || 0);
                  const beanReward = Number(o.bean_reward || 0);
                  const paymentMethod = o.payment_method || "微信支付";
                  const st = statusMap[o.status] || statusMap.pending;
                  const items = Array.isArray(o.items) ? o.items : [];
                  const itemsSummary = items.map((it) => `${it.name} x${it.qty}`).join(", ");
                  return (
                    <TableRow key={o.order_no} className="hover:bg-primary/5">
                      <TableCell className="font-mono text-xs py-2">{o.order_no}</TableCell>
                      <TableCell className="font-mono text-xs py-2 text-muted-foreground">
                        {format(new Date(o.created_at), "MM-dd HH:mm")}
                      </TableCell>
                      <TableCell className="text-xs py-2 text-muted-foreground" title={itemsSummary}>
                        <div className="max-w-[180px] truncate">{itemsSummary || "-"}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs py-2 text-right text-success">
                        ¥{Number(o.total_amount).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-xs py-2 text-right">
                        {couponDiscount > 0 ? (
                          <span className="text-orange-400">
                            -¥{couponDiscount.toFixed(2)}
                            {o.coupon_name && <span className="text-muted-foreground ml-1 text-[10px]">({o.coupon_name})</span>}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs py-2 text-right">
                        {kakaBeanDiscount > 0 ? (
                          <span className="text-amber-400">
                            -¥{kakaBeanDiscount.toFixed(2)}
                            <span className="text-muted-foreground ml-1 text-[10px]">({kakaBeanCount}豆)</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs py-2 text-right font-bold text-primary">
                        ¥{Number(o.paid_amount).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-xs py-2">
                        {paymentMethod.includes("+") ? (
                          <div className="flex flex-wrap gap-0.5">
                            {paymentMethod.split("+").map((m: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-[10px] px-1 py-0 border-border">
                                {m}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">{paymentMethod}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs py-2 text-right">
                        {beanReward > 0 ? (
                          <span className="text-cyan-400 font-mono">+{beanReward}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Badge className={cn("text-[10px]", st.class)}>{st.label}</Badge>
                          {Number(o.reassign_count ?? 0) > 0 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge className="text-[10px] bg-orange-400/15 text-orange-400 border-orange-400/30 cursor-help">
                                  改派 {o.reassign_count} 次
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent side="left" className="text-xs">
                                原: {o.original_merchant_name ?? "-"} → {o.store_name}
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
