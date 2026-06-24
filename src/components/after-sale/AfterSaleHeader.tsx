import { NavLink } from "react-router-dom";
import { MessageSquareWarning } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "review", label: "售后与客诉审核", to: "/after-sales/review" },
  { key: "appeals", label: "商家客诉申诉处理", to: "/after-sales/appeals" },
  { key: "escalations", label: "待处置升级单", to: "/after-sales/escalations" },
] as const;

export function AfterSaleHeader({ active }: { active: "review" | "appeals" | "escalations" }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <MessageSquareWarning className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold text-foreground">售后与客诉</h1>
      </div>
      <nav className="flex gap-6 border-b border-[#333]">
        {TABS.map((t) => (
          <NavLink
            key={t.key}
            to={t.to}
            className={cn(
              "-mb-px border-b-2 pb-2 text-sm transition-colors",
              t.key === active
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
