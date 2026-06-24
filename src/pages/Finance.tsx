import { useState } from "react";
import { Wallet, ArrowDownLeft, ArrowUpRight, Building2, Gift, PiggyBank } from "lucide-react";
import { cn } from "@/lib/utils";
import { FinanceKPIRow } from "@/components/finance/FinanceKPIRow";
import { FundFlowPanel } from "@/components/finance/FundFlowPanel";
import { OperationTrendChart } from "@/components/finance/OperationTrendChart";
import { SettlementStream } from "@/components/finance/SettlementStream";
import { HqGiftBillStream } from "@/components/finance/HqGiftBillStream";
import { DepositLedgerPanel } from "@/components/finance/DepositLedgerPanel";
import { FundPoolPanel } from "@/components/finance/FundPoolPanel";
import { PayablesPanel } from "@/components/finance/PayablesPanel";

type TabType = "overview" | "settlement" | "hqGift" | "deposits";

export default function Finance() {
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  return (
    <div className="h-full flex flex-col gap-2">
      {/* 顶部 Tab 切换 */}
      <div className="flex items-center gap-4 flex-shrink-0">
        <button
          onClick={() => setActiveTab("overview")}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-all",
            activeTab === "overview"
              ? "bg-primary/20 text-primary border border-primary/30"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
        >
          <Wallet className="w-4 h-4" />
          <span>财务总览</span>
        </button>
        <button
          onClick={() => setActiveTab("settlement")}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-all",
            activeTab === "settlement"
              ? "bg-primary/20 text-primary border border-primary/30"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
        >
          <Building2 className="w-4 h-4" />
          <span>门店结算</span>
        </button>
        <button
          onClick={() => setActiveTab("hqGift")}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-all",
            activeTab === "hqGift"
              ? "bg-primary/20 text-primary border border-primary/30"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
        >
          <Gift className="w-4 h-4" />
          <span>总部赠饮账单</span>
        </button>
        <button
          onClick={() => setActiveTab("deposits")}
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-all",
            activeTab === "deposits"
              ? "bg-primary/20 text-primary border border-primary/30"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
        >
          <PiggyBank className="w-4 h-4" />
          <span>保证金台账</span>
        </button>

        {/* 右侧状态指示 */}
        <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <ArrowDownLeft className="w-3 h-3 text-success" />
            <span>进项</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ArrowUpRight className="w-3 h-3 text-destructive" />
            <span>出项</span>
          </div>
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
        </div>
      </div>

      {/* KPI 指标行 */}
      <div className="flex-shrink-0">
        <FinanceKPIRow />
      </div>

      {activeTab === "overview" ? (
        <>
          {/* 中间行: 资金流向(窄) + 经营趋势(宽60%) */}
          <div className="flex flex-col md:flex-row gap-2 flex-1 min-h-0">
            <div className="w-full md:w-[40%] min-w-0 h-full">
              <FundFlowPanel />
            </div>
            <div className="w-full md:w-[60%] min-w-0 h-full">
              <OperationTrendChart />
            </div>
          </div>

          {/* 底部行: 沉淀资金(20%) + 应付款项(80%) */}
          <div className="min-h-[160px] flex-shrink-0 flex flex-col md:flex-row gap-2">
            <div className="w-full md:w-[20%] md:min-w-[180px]">
              <FundPoolPanel />
            </div>
            <div className="w-full md:w-[80%] min-w-0">
              <PayablesPanel />
            </div>
          </div>
        </>
      ) : activeTab === "settlement" ? (
        /* 门店结算视图 */
        <div className="flex-1 min-h-0">
          <SettlementStream />
        </div>
      ) : activeTab === "hqGift" ? (
        /* 总部赠饮原物料账单视图 */
        <div className="flex-1 min-h-0">
          <HqGiftBillStream />
        </div>
      ) : (
        /* 保证金台账视图 */
        <div className="flex-1 min-h-0">
          <DepositLedgerPanel />
        </div>
      )}
    </div>
  );
}
