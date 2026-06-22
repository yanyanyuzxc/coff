import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Power, Ticket, CheckCircle2, Send, BarChart2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CouponDrawer } from "./CouponDrawer";
import { useCoupons, useUpdateCouponStatus, useCouponAnalytics, useMarketingOverview, type CouponItem } from "@/hooks/use-marketing";

const typeLabels: Record<string, string> = { fixed: "满减", discount: "折扣", freebie: "赠品" };
const categoryLabels: Record<string, string> = { product: "商品券", delivery: "配送券" };

type CategoryFilter = "all" | "product" | "delivery";

export function CouponTemplates() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<CouponItem | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const { data: couponsData } = useCoupons();
  const allCoupons = couponsData?.items ?? [];
  const coupons = categoryFilter === "all"
    ? allCoupons
    : allCoupons.filter((c) => c.category === categoryFilter);

  const { data: overview } = useMarketingOverview();
  const { data: analyticsData } = useCouponAnalytics();
  const analyticsItems = analyticsData?.items ?? [];

  const activeCount = allCoupons.filter((c) => c.status === "active").length;
  const totalIssued = analyticsItems.reduce((s, a) => s + (a.totalIssued ?? 0), 0);
  const totalUsed = analyticsItems.reduce((s, a) => s + (a.usedCount ?? 0), 0);
  const overallRedemptionRate = totalIssued > 0 ? (totalUsed / totalIssued) * 100 : 0;

  const toggleMutation = useUpdateCouponStatus();

  const handleToggle = (c: CouponItem) => {
    const newStatus = c.status === "active" ? "inactive" : "active";
    toggleMutation.mutate(
      { id: c.id, status: newStatus },
      { onError: (e) => toast({ title: "操作失败", description: e.message, variant: "destructive" }) }
    );
  };

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (c: CouponItem) => {
    setEditing(c);
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* 统计 KPI 行 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1.5">
            <Ticket className="w-3.5 h-3.5" />
            <span>券种总数</span>
          </div>
          <div className="numeric text-xl font-semibold text-foreground">
            {overview?.totalCoupons ?? allCoupons.length}
            <span className="text-xs text-muted-foreground ml-1">种</span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>活跃中</span>
          </div>
          <div className="numeric text-xl font-semibold text-foreground">
            {activeCount}
            <span className="text-xs text-muted-foreground ml-1">种</span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1.5">
            <Send className="w-3.5 h-3.5" />
            <span>总发放量</span>
          </div>
          <div className="numeric text-xl font-semibold text-foreground">
            {totalIssued.toLocaleString()}
            <span className="text-xs text-muted-foreground ml-1">张</span>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1.5">
            <BarChart2 className="w-3.5 h-3.5" />
            <span>核销率</span>
          </div>
          <div className={`numeric text-xl font-semibold ${overallRedemptionRate < 10 && totalIssued > 0 ? "text-destructive" : "text-foreground"}`}>
            {overallRedemptionRate.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as CategoryFilter)}>
          <SelectTrigger className="h-8 w-[140px] text-xs bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分类</SelectItem>
            <SelectItem value="product">商品券</SelectItem>
            <SelectItem value="delivery">配送券</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" />
          新建券模板
        </Button>
      </div>

      <CouponDrawer open={drawerOpen} onOpenChange={setDrawerOpen} editing={editing} />

      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>券名称</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>面额</TableHead>
              <TableHead>门槛</TableHead>
              <TableHead>库存总量</TableHead>
              <TableHead>有效期</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.map((c) => (
              <TableRow key={c.id} className="border-border">
                <TableCell className="font-medium max-w-[180px] truncate" title={c.name}>{c.name}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-normal ${c.category === "delivery" ? "border-cyan-500/40 text-cyan-300" : "border-primary/40 text-primary"}`}
                  >
                    {categoryLabels[c.category] ?? c.category ?? "-"}
                  </Badge>
                </TableCell>
                <TableCell>{typeLabels[c.type] ?? c.type}</TableCell>
                <TableCell className="numeric">
                  {c.type === "discount" ? `${(c.value * 10)}折` : `¥${c.value}`}
                </TableCell>
                <TableCell className="numeric">¥{c.minOrder ?? 0}</TableCell>
                <TableCell className="numeric">
                  {c.totalQuota != null ? c.totalQuota.toLocaleString() : "不限"}
                </TableCell>
                <TableCell className="numeric">{c.validDays}天</TableCell>
                <TableCell>
                  <Badge variant={c.status === "active" ? "default" : "secondary"} className="text-xs">
                    {c.status === "active" ? "活跃" : "停用"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => handleToggle(c)}
                    disabled={toggleMutation.isPending}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {coupons.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground py-8">暂无券模板</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
