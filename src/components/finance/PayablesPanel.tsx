import { ArrowUpRight, Package, Store, Truck, Cpu, Ticket, MoreHorizontal } from "lucide-react";
import { usePayables } from "@/hooks/use-finance";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const FREIGHT_TOOLTIP =
  "UU 平台净支出 = 改派补贴（商家拒接/超时未接时平台为新商家承担的运费差额）+ 平台承担的 UU 取消手续费。商家承担的取消费通过结算扣回，不计入此项。";

interface PayableItemProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  percentage: number;
}

function PayableItem({ icon, label, value, percentage }: PayableItemProps) {
  const formatValue = (v: number) => {
    if (v >= 10000) {
      return `¥${(v / 10000).toFixed(1)}万`;
    }
    return `¥${v.toLocaleString()}`;
  };

  const isFreight = label.includes("运费");
  const labelNode = (
    <span className={cn("text-xs text-muted-foreground truncate", isFreight && "cursor-help underline decoration-dotted")}>
      {label}
    </span>
  );

  return (
    <div className="flex items-center gap-2 p-2 bg-[#1a1a1a] rounded-lg">
      <div className="w-7 h-7 rounded bg-destructive/10 flex items-center justify-center text-destructive">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          {isFreight ? (
            <Tooltip>
              <TooltipTrigger asChild>{labelNode}</TooltipTrigger>
              <TooltipContent side="top" className="text-xs max-w-[260px]">
                {FREIGHT_TOOLTIP}
              </TooltipContent>
            </Tooltip>
          ) : (
            labelNode
          )}
          <span className="font-mono text-xs font-bold text-destructive tabular-nums shrink-0 ml-1">
            {formatValue(value)}
          </span>
        </div>
        <div className="h-1 bg-[#333] rounded-full mt-1 overflow-hidden">
          <div 
            className="h-full bg-destructive/60 rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}

// Map API category string to icon
function categoryIcon(category: string) {
  if (category.includes("物料")) return <Package className="w-3.5 h-3.5" />;
  if (category.includes("门店") || category.includes("结算")) return <Store className="w-3.5 h-3.5" />;
  if (category.includes("运")) return <Truck className="w-3.5 h-3.5" />;
  if (category.includes("API") || category.includes("api")) return <Cpu className="w-3.5 h-3.5" />;
  if (category.includes("券") || category.includes("优惠")) return <Ticket className="w-3.5 h-3.5" />;
  return <MoreHorizontal className="w-3.5 h-3.5" />;
}

export function PayablesPanel() {
  const { data, loading } = usePayables();

  const totalPayable = data?.totalPayable ?? 0;
  const payables = data?.items.map((item) => ({
    icon: categoryIcon(item.category),
    label: item.category,
    value: item.amount,
    percentage: item.percentage,
  })) ?? [];

  const formatValue = (v: number) => {
    if (v >= 10000) {
      return `¥${(v / 10000).toFixed(2)}万`;
    }
    return `¥${v.toLocaleString()}`;
  };

  return (
    <div className="bg-card border border-secondary rounded-lg p-3 h-full flex flex-col">
      {/* 标题 */}
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 bg-destructive rounded-full" />
          <span className="text-sm font-medium">应付款项</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ArrowUpRight className="w-3.5 h-3.5 text-destructive" />
          <span className="font-mono text-sm font-bold text-destructive tabular-nums">
            {loading ? "--" : formatValue(totalPayable)}
          </span>
        </div>
      </div>

      {/* 应付款项列表 */}
      <div className="flex-1 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
        {loading ? (
          <div className="col-span-2 md:col-span-3 lg:col-span-5 flex items-center justify-center text-muted-foreground text-sm">
            加载中...
          </div>
        ) : (
          payables.map((item, index) => (
            <PayableItem key={index} {...item} />
          ))
        )}
      </div>
    </div>
  );
}
