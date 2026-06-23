import { useState } from "react";
import { Gift, CalendarDays, Coffee, Package, FlaskConical, Coins, Info } from "lucide-react";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { useHqGiftMaterialBill, type HqGiftBillItem } from "@/hooks/use-finance";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const PAGE_SIZE = 20;

/** 来源标签样式：补差垫资 / 平台兜底 / 两者皆是 */
const sourceConfig: Record<HqGiftBillItem["sourceType"], { label: string; className: string }> = {
  subsidy: { label: "下单补差", className: "text-primary bg-primary/10 border-primary/30" },
  platform_fallback: { label: "平台兜底", className: "text-blue-400 bg-blue-400/10 border-blue-400/30" },
  both: { label: "补差+兜底", className: "text-amber-400 bg-amber-400/10 border-amber-400/30" },
};

/** 默认周期：上一个完整自然周（周日~周六），与门店结算保持一致。 */
function getLastWeekDates() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() - dayOfWeek);
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - 6);
  return { start: startDate, end: endDate };
}

function fmtCurrency(value: number): string {
  return `¥${(value ?? 0).toFixed(2)}`;
}

function fmtDateTime(s: string | null): string {
  if (!s) return "—";
  return new Date(s).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const GRID = "grid-cols-[1fr_120px_64px_56px_88px_80px_96px]";

export function HqGiftBillStream() {
  const lastWeek = getLastWeekDates();
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: lastWeek.start,
    to: lastWeek.end,
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [page, setPage] = useState(1);

  const periodStart = dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : "";
  const periodEnd = dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : "";

  const { items, summary, total, loading } = useHqGiftMaterialBill(
    periodStart,
    periodEnd,
    page,
    PAGE_SIZE,
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="bg-card border border-secondary rounded-lg p-3 h-full flex flex-col">
      {/* 标题栏 + 周期选择 */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">总部赠饮原物料账单</span>
          </div>

          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <button className="flex items-center gap-1.5 px-2 py-1 bg-[#121212] rounded border border-[#333] text-xs hover:border-primary/50 transition-colors cursor-pointer">
                <CalendarDays className="w-3 h-3 text-muted-foreground" />
                <span className="font-mono text-muted-foreground">{periodStart || "--"}</span>
                <span className="text-muted-foreground">~</span>
                <span className="font-mono text-muted-foreground">{periodEnd || "--"}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-[#1a1a1a] border border-[#333]" align="start">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={(range) => {
                  setDateRange(range);
                  setPage(1);
                  if (range?.from && range?.to) setCalendarOpen(false);
                }}
                numberOfMonths={2}
                disabled={{ after: new Date() }}
                classNames={{ day_today: "text-foreground font-normal" }}
              />
            </PopoverContent>
          </Popover>
        </div>

        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors">
                <Info className="w-3 h-3" />
                <span>对账口径</span>
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-[360px] text-xs leading-relaxed">
              <p className="font-medium mb-1">总部自担原物料的赠饮单（契约 §2.5）</p>
              <ul className="space-y-0.5 text-muted-foreground">
                <li>· 范围：下单补差垫资（is_hq_subsidized，含 0 元购/大额券免单）+ 售后平台兜底（claim_responsibility=platform）</li>
                <li>· 仅统计已制作（已接单）的单，未制作即取消的不计</li>
                <li>· 不含跑腿责任补发单（其物料另向跑腿平台索赔）</li>
                <li>· 实时口径：历史周期可能因后续售后改判被追溯加单</li>
                <li>· 明细金额逐单舍入，合计以「汇总条」为准（Σ明细可能有分级舍入差）</li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* 汇总统计 */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-3 py-2 px-3 bg-[#121212] rounded border border-[#333] flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">赠饮单</span>
          <span className="font-mono text-sm font-bold text-white tabular-nums">{summary.orderCount}单</span>
          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
            (补差{summary.subsidyOrderCount}/兜底{summary.platformFallbackOrderCount})
          </span>
        </div>
        <div className="w-px h-4 bg-[#333]" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">杯数</span>
          <span className="font-mono text-sm font-bold text-white tabular-nums">{summary.totalCups}杯</span>
        </div>
        <div className="w-px h-4 bg-[#333]" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">BOM物料</span>
          <span className="font-mono text-sm font-bold text-blue-400 tabular-nums">{fmtCurrency(summary.bomMaterialCost)}</span>
        </div>
        <div className="w-px h-4 bg-[#333]" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">包材</span>
          <span className="font-mono text-sm font-bold text-cyan-400 tabular-nums">{fmtCurrency(summary.packagingCost)}</span>
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2" title="下单补差单 hq_subsidy_amount 汇总，仅参考">
          <span className="text-xs text-muted-foreground">补差垫资额</span>
          <span className="font-mono text-sm font-bold text-orange-400 tabular-nums">{fmtCurrency(summary.hqSubsidyAmount)}</span>
        </div>
        <div className="w-px h-4 bg-[#333]" />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">原物料合计</span>
          <span className="font-mono text-sm font-extrabold text-primary tabular-nums">{fmtCurrency(summary.totalMaterialCost)}</span>
        </div>
      </div>

      {/* 横向滚动容器：表头与列表共用 */}
      <div className="flex-1 min-h-0 flex flex-col overflow-x-auto">
        <div className="min-w-[720px] flex-1 min-h-0 flex flex-col">
          {/* 表头 */}
          <div className={cn("grid gap-2 px-2 py-1.5 text-xs text-muted-foreground border-b border-[#333] flex-shrink-0", GRID)}>
            <span>门店 / 单号</span>
            <span>下单时间</span>
            <span className="text-center">来源</span>
            <span className="text-right">杯数</span>
            <span className="text-right" title="该单 BOM 物料成本">BOM物料</span>
            <span className="text-right" title="该单包材成本">包材</span>
            <span className="text-right">原物料合计</span>
          </div>

          {/* 明细列表 */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">加载中...</div>
            ) : items.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">该周期暂无总部赠饮单</div>
            ) : (
              items.map((it, index) => (
                <div
                  key={it.orderId}
                  className={cn(
                    "grid gap-2 px-2 py-2 text-sm border-b border-[#222] last:border-0 hover:bg-primary/5 transition-colors",
                    GRID,
                    index === 0 && "bg-primary/5",
                  )}
                >
                  <div className="min-w-0">
                    <div className="truncate text-foreground">{it.storeName || "—"}</div>
                    <div className="font-mono text-[10px] text-muted-foreground truncate mt-0.5" title={it.orderNumber}>
                      {it.orderNumber}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground self-center">{fmtDateTime(it.createdAt)}</span>
                  <span className="self-center text-center">
                    <span className={cn("px-1.5 py-px rounded text-[10px] border", sourceConfig[it.sourceType]?.className)}>
                      {sourceConfig[it.sourceType]?.label ?? it.sourceType}
                    </span>
                  </span>
                  <span className="text-right font-mono tabular-nums text-muted-foreground self-center">{it.cups}</span>
                  <span className="text-right font-mono tabular-nums text-blue-400 self-center">{fmtCurrency(it.bomMaterialCost)}</span>
                  <span className="text-right font-mono tabular-nums text-cyan-400 self-center">{fmtCurrency(it.packagingCost)}</span>
                  <span className="text-right font-mono tabular-nums font-bold text-primary self-center">{fmtCurrency(it.materialCost)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 底部：分页 + 口径说明 */}
      <div className="flex-shrink-0 pt-2 border-t border-[#333] mt-2 space-y-1.5">
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono">共 {total} 条，第 {page} / {totalPages} 页</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                上一页
              </Button>
              <Button variant="outline" size="sm" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                下一页
              </Button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><Coffee className="w-3 h-3" />总部自担赠饮</span>
          <span className="flex items-center gap-1"><FlaskConical className="w-3 h-3" />BOM 物料</span>
          <span className="flex items-center gap-1"><Package className="w-3 h-3" />包材</span>
          <span className="flex items-center gap-1"><Coins className="w-3 h-3" />发票开给总部·营销促销商品</span>
          {total > 0 && total <= PAGE_SIZE && <span className="ml-auto font-mono">共 {total} 条</span>}
        </div>
      </div>
    </div>
  );
}
