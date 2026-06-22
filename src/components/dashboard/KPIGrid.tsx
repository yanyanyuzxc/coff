import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Coffee, DollarSign, Users, Store, UserPlus, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKPI } from "@/hooks/use-dashboard";

interface KPICardProps {
  title: string;
  value: string;
  subValue?: string;
  trend?: number;
  icon: React.ElementType;
}

function KPICard({ title, value, subValue, trend, icon: Icon }: KPICardProps) {
  return (
    <div
      className={cn(
        "bg-[#121212] border border-[#333333] rounded-lg p-2.5 transition-all duration-300",
        "hover:border-primary/50 group cursor-default"
      )}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-[#9CA3AF] truncate">{title}</span>
        <Icon className="w-3 h-3 text-[#9CA3AF] flex-shrink-0" />
      </div>
      <div className="font-mono text-lg font-extrabold text-white tabular-nums leading-tight truncate">
        {value}
      </div>
      {(subValue || trend !== undefined) && (
        <div className="flex items-center gap-1 mt-0.5">
          {trend !== undefined && (
            <>
              {trend >= 0 ? (
                <TrendingUp className="w-2.5 h-2.5 text-success" />
              ) : (
                <TrendingDown className="w-2.5 h-2.5 text-destructive" />
              )}
              <span className={cn("text-[10px] font-mono tabular-nums", trend >= 0 ? "text-success" : "text-destructive")}>
                {trend >= 0 ? "+" : ""}{trend}%
              </span>
            </>
          )}
          {subValue && <span className="text-[10px] text-[#9CA3AF] truncate">{subValue}</span>}
        </div>
      )}
    </div>
  );
}

function MerchantCard({ activeCount, totalCount }: { activeCount: number; totalCount: number }) {
  const [displayActive, setDisplayActive] = useState(0);
  const [displayTotal, setDisplayTotal] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 20;
    const stepTime = duration / steps;

    let currentStep = 0;
    const timer = setInterval(() => {
      currentStep++;
      setDisplayActive(Math.round((activeCount * currentStep) / steps));
      setDisplayTotal(Math.round((totalCount * currentStep) / steps));

      if (currentStep >= steps) clearInterval(timer);
    }, stepTime);

    return () => clearInterval(timer);
  }, [activeCount, totalCount]);

  return (
    <div
      className={cn(
        "bg-[#121212] border border-[#333333] rounded-lg p-2.5 transition-all duration-300",
        "hover:border-primary/50 group cursor-default"
      )}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-[#9CA3AF]">营业商户</span>
        <Store className="w-3 h-3 text-[#9CA3AF]" />
      </div>
      <div className="flex items-baseline gap-0.5 min-w-0">
        <span className="font-mono text-lg font-extrabold text-white tabular-nums truncate">{displayActive}</span>
        <span className="font-mono text-sm text-[#9CA3AF] tabular-nums shrink-0">/{displayTotal}</span>
      </div>
      <span className="text-[10px] text-[#9CA3AF] mt-0.5">在线/注册</span>
    </div>
  );
}

function SKUCard({ items }: { items: { productName: string; proportion: number }[] }) {
  const colors = [
    "bg-orange-500", "bg-cyan-500", "bg-amber-500", "bg-blue-500", "bg-purple-500",
    "bg-emerald-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500", "bg-pink-500",
  ];

  return (
    <div
      className={cn(
        "bg-[#121212] border border-[#333333] rounded-lg p-2.5 transition-all duration-300",
        "hover:border-primary/50 group cursor-default col-span-2 md:col-span-4 xl:col-span-3"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] text-[#9CA3AF]">SKU 占比</span>
        <Package className="w-3 h-3 text-[#9CA3AF]" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-3 gap-y-1.5 max-h-20 overflow-y-auto">
        {items.map((item, i) => {
          const name = item.productName.length > 4 ? item.productName.slice(0, 4) : item.productName;
          const pct = Math.round(item.proportion);
          return (
            <div key={item.productName} className="space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-[#9CA3AF] truncate">{name}</span>
                <span className="font-mono text-[10px] font-bold text-white tabular-nums">{pct}%</span>
              </div>
              <div className="h-1 bg-[#333333] rounded-full overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", colors[i] || "bg-gray-500")}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RepurchaseCard({ rate }: { rate: number }) {
  return (
    <div
      className={cn(
        "bg-[#121212] border border-[#333333] rounded-lg p-2.5 transition-all duration-300",
        "hover:border-primary/50 group cursor-default"
      )}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-[#9CA3AF]">今日复购</span>
        <Users className="w-3 h-3 text-[#9CA3AF]" />
      </div>
      <div className="font-mono text-lg font-extrabold text-white tabular-nums leading-tight truncate">
        {rate.toFixed(1)}%
      </div>
      <span className="text-[10px] text-[#9CA3AF]">老用户占比</span>
    </div>
  );
}

export function KPIGrid() {
  const { data, isLoading } = useKPI();

  const merchantStats = data?.merchantStats ?? { activeCount: 0, totalCount: 0 };
  const todayRevenue = data?.todayRevenue ?? { amount: 0, trend: 0 };
  const todayOrders = data?.todayOrders ?? { count: 0, trend: 0 };
  const repurchaseRate = data?.repurchaseRate ?? 0;
  const userGrowth = data?.userGrowth ?? { todayNew: 0, totalRegistered: 0 };
  const skuDistribution = data?.skuDistribution ?? [];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2">
      <MerchantCard activeCount={merchantStats.activeCount} totalCount={merchantStats.totalCount} />
      <KPICard
        title="今日营收"
        value={isLoading ? "—" : `¥${todayRevenue.amount.toLocaleString()}`}
        subValue="较昨日同时段"
        trend={todayRevenue.trend}
        icon={DollarSign}
      />
      <KPICard
        title="今日出杯"
        value={isLoading ? "—" : todayOrders.count.toLocaleString()}
        subValue="较昨日同时段"
        trend={todayOrders.trend}
        icon={Coffee}
      />
      <RepurchaseCard rate={repurchaseRate} />
      <KPICard
        title="用户增长"
        value={isLoading ? "—" : `+${userGrowth.todayNew}`}
        subValue={`总用户 ${userGrowth.totalRegistered.toLocaleString()}`}
        icon={UserPlus}
      />
      <SKUCard items={skuDistribution} />
    </div>
  );
}
