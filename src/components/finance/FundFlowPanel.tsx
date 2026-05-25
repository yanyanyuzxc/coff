import { ArrowDownLeft, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCashflowData } from "@/hooks/use-finance";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const FREIGHT_TOOLTIP =
  "UU 平台净支出 = 改派补贴（商家拒接/超时未接时平台为新商家承担的运费差额）+ 平台承担的 UU 取消手续费。商家承担的取消费通过结算扣回，不计入此项。";

interface FlowItemProps {
  label: string;
  value: number;
  type: "income" | "expense";
  percentage?: number;
}

function FlowItem({ label, value, type, percentage }: FlowItemProps) {
  const formatValue = (v: number) => {
    const absValue = Math.abs(v);
    if (absValue >= 10000) {
      return `${v < 0 ? "-" : ""}¥${(absValue / 10000).toFixed(1)}万`;
    }
    return `${v < 0 ? "-" : ""}¥${absValue.toLocaleString()}`;
  };

  const getColor = () => type === "income" ? "text-success" : "text-destructive";
  const getIcon = () => type === "income" 
    ? <ArrowDownLeft className="w-3.5 h-3.5" /> 
    : <ArrowUpRight className="w-3.5 h-3.5" />;
  const getBarColor = () => type === "income" ? "bg-success" : "bg-destructive";

  const isFreight = label.includes("运费");
  const labelNode = (
    <span className={cn("text-xs text-[#9CA3AF] truncate", isFreight && "cursor-help underline decoration-dotted")}>
      {label}
    </span>
  );

  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-[#222] last:border-0">
      <div className={cn("flex items-center justify-center w-6 h-6 rounded bg-[#1a1a1a]", getColor())}>
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          {isFreight ? (
            <Tooltip>
              <TooltipTrigger asChild>{labelNode}</TooltipTrigger>
              <TooltipContent side="right" className="text-xs max-w-[260px]">
                {FREIGHT_TOOLTIP}
              </TooltipContent>
            </Tooltip>
          ) : (
            labelNode
          )}
          <span className={cn("font-mono text-xs font-bold tabular-nums", getColor())}>
            {formatValue(value)}
          </span>
        </div>
        {percentage !== undefined && (
          <div className="h-1 bg-[#333333] rounded-full overflow-hidden">
            <div 
              className={cn("h-full rounded-full transition-all duration-700", getBarColor())}
              style={{ width: `${Math.min(Math.abs(percentage), 100)}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function FundFlowPanel() {
  const { data, loading } = useCashflowData();

  const grossProfit = data?.grossProfit ?? 0;
  const grossMarginPct = data ? (data.grossMargin * 100).toFixed(1) : "--";

  const flowItems =
    data?.items.map((item) => ({
      label: item.itemName,
      value: item.amount,
      type: item.type === "income" ? "income" : "expense",
      percentage: item.percentage,
    })) ?? [];

  return (
    <div className="bg-card border border-secondary rounded-lg p-3 h-full flex flex-col">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 bg-primary rounded-full" />
          <span className="text-sm font-medium">资金流向</span>
        </div>
        <span className="text-xs text-muted-foreground">本月累计</span>
      </div>

      {/* 流水列表 */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            加载中...
          </div>
        ) : (
          <div className="space-y-0.5">
            {flowItems.map((item, index) => (
              <FlowItem key={index} {...item} />
            ))}
          </div>
        )}
      </div>

      {/* 总毛利汇总 */}
      <div className="flex-shrink-0 pt-2 mt-2 border-t border-[#333]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              grossProfit >= 0 ? "bg-primary" : "bg-destructive"
            )} />
            <span className="text-xs text-[#9CA3AF]">总毛利</span>
          </div>
          <span className={cn(
            "font-mono text-lg font-extrabold tabular-nums",
            grossProfit >= 0 ? "text-primary" : "text-destructive"
          )}>
            {loading ? "--" : (
              grossProfit >= 10000 
                ? `¥${(grossProfit / 10000).toFixed(2)}万`
                : `¥${grossProfit.toLocaleString()}`
            )}
          </span>
        </div>
        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
          <span>毛利率 <span className="font-mono text-foreground">{loading ? "--" : `${grossMarginPct}%`}</span></span>
        </div>
      </div>
    </div>
  );
}
