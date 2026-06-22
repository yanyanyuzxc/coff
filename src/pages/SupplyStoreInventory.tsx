import { useState, useMemo } from "react";
import { ArrowLeft, Store, BarChart3, Settings2, Truck, ShoppingCart, ClipboardCheck, ChevronRight, AlertTriangle, CheckCircle, Download, Search, ChevronDown, ChevronUp, Package, Receipt } from "lucide-react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { DeadlineDialog } from "@/components/supply/DeadlineDialog";
import { useCreateCompensation, type CompensationReason } from "@/hooks/use-compensations";
import { useDosSnapshot, type StoreDosStat, type DosStatus } from "@/hooks/use-supply-dashboard";
import { useStoreInventorySnapshot } from "@/hooks/use-supply-adjust";
import { useStores } from "@/hooks/use-stores";
import { useReplenishmentSuggestions, useDispatchReplenishment } from "@/hooks/use-supply-push";
import {
  useReplenishmentPolicies, useBatchApplyPolicy, useAutoMode, useSetAutoMode,
  useMerchantRequests, useMerchantRequestDetail, useApproveMerchantRequest, useRejectMerchantRequest,
  useShipMerchantRequest, useReceiveMerchantRequest, useExportMerchantRequests,
  useStoreStocktake, useConfirmStocktake, useExportStocktake,
  useThresholdOverview,
  type MerchantRequest,
} from "@/hooks/use-supply-store-inventory";
import { ERROR_CODES, isApiError } from "@/lib/request";

// ── Status helpers ─────────────────────────────────────────────────────────────

const statusLabel = { safe: "正常", warning: "预警", meltdown: "熔断" } as const;
const statusColor = { safe: "text-green-400", warning: "text-yellow-400", meltdown: "text-red-400" } as const;
const statusBg = {
  safe: "bg-green-500/20 text-green-400 border-green-500/30",
  warning: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  meltdown: "bg-red-500/20 text-red-400 border-red-500/30",
} as const;

const reqStatusMap: Record<string, { label: string; cls: string }> = {
  pending: { label: "待审批", cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  pending_shipment: { label: "待发货", cls: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
  in_transit: { label: "待配送", cls: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  completed: { label: "已完成", cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  rejected: { label: "已拒绝", cls: "bg-red-500/20 text-red-400 border-red-500/30" },
};

// ── Tab 1: Dashboard ──────────────────────────────────────────────────────────

function DashboardTab() {
  const [selectedStore, setSelectedStore] = useState<StoreDosStat | null>(null);
  const { data } = useDosSnapshot();
  const stores = data?.stores ?? [];

  const { data: snapshotItems = [] } = useStoreInventorySnapshot(selectedStore?.storeId ?? null);

  const summary = useMemo(() => {
    const counts = { safe: 0, warning: 0, meltdown: 0 };
    stores.forEach((s) => { counts[s.status as DosStatus]++; });
    return counts;
  }, [stores]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {(["safe", "warning", "meltdown"] as const).map((k) => (
          <Card key={k} className="bg-[#121212] border-[#333]">
            <CardContent className="py-4 text-center">
              <div className={`text-3xl font-mono font-bold ${statusColor[k]}`}>{summary[k]}</div>
              <div className="text-xs text-muted-foreground mt-1">{statusLabel[k]}门店</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="p-0">
          <div className="max-h-[calc(100vh-260px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[#121212] z-10">
              <tr className="border-b border-[#333] text-muted-foreground text-xs">
                <th className="text-left p-3">门店</th>
                <th className="text-left p-3">瓶颈物料</th>
                <th className="text-right p-3">可用天数 (DoS)</th>
                <th className="text-center p-3">状态</th>
                <th className="text-center p-3"></th>
              </tr>
            </thead>
            <tbody>
              {stores.map((store) => (
                <tr
                  key={store.storeId}
                  className="border-b border-[#222] hover:bg-[#1a1a1a] cursor-pointer"
                  onClick={() => setSelectedStore(store)}
                >
                  <td className="p-3 font-medium text-foreground">{store.storeName}</td>
                  <td className="p-3">
                    <span className={statusColor[store.status as DosStatus]}>
                      {store.bottleneckMaterialName || "-"}
                    </span>
                  </td>
                  <td className={`p-3 text-right font-mono font-bold ${
                    store.dos <= 2 ? "text-red-400" : store.dos <= 4 ? "text-yellow-400" : "text-green-400"
                  }`}>
                    {store.dos.toFixed(1)} 天
                  </td>
                  <td className="p-3 text-center">
                    <Badge variant="outline" className={statusBg[store.status as DosStatus]}>
                      {statusLabel[store.status as DosStatus]}
                    </Badge>
                  </td>
                  <td className="p-3 text-center">
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>

      <Sheet open={!!selectedStore} onOpenChange={() => setSelectedStore(null)}>
        <SheetContent className="bg-[#0a0a0a] border-[#333] w-[420px] sm:max-w-[420px]">
          {selectedStore && (
            <>
              <SheetHeader>
                <SheetTitle className="text-foreground">{selectedStore.storeName} — 库存快照</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                {snapshotItems.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-8">加载中...</p>
                ) : (
                  snapshotItems.map((item) => (
                    <div key={item.materialId} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{item.materialName}</span>
                        <span className={`font-mono font-bold ${
                          item.currentPct <= item.shutdownPct ? "text-red-400"
                          : item.currentPct <= item.restockPct ? "text-yellow-400"
                          : "text-green-400"
                        }`}>
                          {item.currentQuantity.toLocaleString()} {item.unitUsage}
                        </span>
                      </div>
                      <Progress value={item.currentPct} className="h-2" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>熔断线 {item.shutdownPct}%</span>
                        <span>备货线 {item.restockPct}%</span>
                        <span>满载 {item.fullCapacity.toLocaleString()}{item.unitUsage}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ── Tab 2: Strategy ───────────────────────────────────────────────────────────

function StrategyTab() {
  const [selectedMaterialId, setSelectedMaterialId] = useState("");
  const [restockVal, setRestockVal] = useState("");
  const [shutdownVal, setShutdownVal] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStoreIds, setSelectedStoreIds] = useState<Set<string>>(new Set());

  const { activeStores } = useStores();
  const { data: policies = [] } = useReplenishmentPolicies();
  const { data: thresholdItems = [] } = useThresholdOverview();
  const batchApplyMutation = useBatchApplyPolicy();

  // Deduplicate policies by materialId for summary table
  const filteredStores = activeStores.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const thresholdPlaceholder = useMemo(() => {
    if (selectedStoreIds.size === 0 || !selectedMaterialId) return { restock: "", shutdown: "" };
    const relevant = policies.filter(
      (p) => p.materialId === selectedMaterialId && selectedStoreIds.has(p.storeId)
    );
    if (relevant.length === 0) return { restock: "", shutdown: "" };
    const restockSet = new Set(relevant.map((p) => p.restockPct));
    const shutdownSet = new Set(relevant.map((p) => p.shutdownPct));
    return {
      restock: restockSet.size === 1 ? `当前 ${[...restockSet][0]}%` : "",
      shutdown: shutdownSet.size === 1 ? `当前 ${[...shutdownSet][0]}%` : "",
    };
  }, [policies, selectedMaterialId, selectedStoreIds]);

  const toggleStore = (id: string) => {
    const next = new Set(selectedStoreIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedStoreIds(next);
  };

  const handleApply = () => {
    if (!selectedMaterialId) { toast.error("请选择物料"); return; }
    if (selectedStoreIds.size === 0) { toast.error("请至少选择一家门店"); return; }
    const r = restockVal ? Number(restockVal) : undefined;
    const s = shutdownVal ? Number(shutdownVal) : undefined;
    if (r !== undefined && (r < 0 || r > 100)) { toast.error("备货阈值须 0-100"); return; }
    if (s !== undefined && (s < 0 || s > 100)) { toast.error("熔断阈值须 0-100"); return; }
    if (r !== undefined && s !== undefined && s >= r) { toast.error("熔断线须低于备货线"); return; }

    batchApplyMutation.mutate(
      { materialId: selectedMaterialId, storeIds: Array.from(selectedStoreIds), restockPct: r, shutdownPct: s },
      {
        onSuccess: () => {
          toast.success(`阈值已应用至 ${selectedStoreIds.size} 家门店`);
          setRestockVal(""); setShutdownVal("");
        },
        onError: () => toast.error("操作失败"),
      }
    );
  };

  return (
    <div className="space-y-6">
      <Card className="bg-[#121212] border-[#333]">
        <CardHeader><CardTitle className="text-base text-foreground">当前阈值总览</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#333] text-muted-foreground text-xs">
                <th className="text-left p-2">物料</th>
                <th className="text-right p-2">备货线</th>
                <th className="text-right p-2">熔断线</th>
                <th className="text-right p-2">满载容量</th>
                <th className="text-right p-2">MPU</th>
              </tr>
            </thead>
            <tbody>
              {thresholdItems.map((m) => (
                <tr key={m.materialId} className="border-b border-[#222]">
                  <td className="p-2 text-foreground">{m.materialName}</td>
                  <td className="p-2 text-right font-mono text-yellow-400">{m.restockPct}%</td>
                  <td className="p-2 text-right font-mono text-red-400">{m.shutdownPct}%</td>
                  <td className="p-2 text-right font-mono text-muted-foreground">
                    {m.fullCapacity != null ? `${m.fullCapacity.toLocaleString()} ${m.unitUsage}` : '—'}
                  </td>
                  <td className="p-2 text-right font-mono text-muted-foreground">
                    {m.mpu != null ? `${m.mpu} ${m.unitUsage}/${m.unitPurchase}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-[#121212] border-[#333]">
          <CardHeader>
            <CardTitle className="text-base text-foreground flex items-center justify-between">
              <span>门店选择器</span>
              <span className="text-xs font-normal text-muted-foreground">已选 {selectedStoreIds.size}/{activeStores.length}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input placeholder="搜索门店名称..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8 bg-[#0a0a0a] border-[#333]" />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="text-xs border-[#333]" onClick={() => setSelectedStoreIds(new Set(activeStores.map((s) => s.id)))}>全选</Button>
              <Button size="sm" variant="outline" className="text-xs border-[#333]" onClick={() => setSelectedStoreIds(new Set())}>清空</Button>
            </div>
            <div className="max-h-[280px] overflow-y-auto space-y-1">
              {filteredStores.map((s) => (
                <label key={s.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#1a1a1a] cursor-pointer text-sm">
                  <Checkbox checked={selectedStoreIds.has(s.id)} onCheckedChange={() => toggleStore(s.id)} />
                  <span className="text-foreground">{s.name}</span>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#121212] border-[#333]">
          <CardHeader><CardTitle className="text-base text-foreground">批量修改阈值</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">目标物料</Label>
              <Select value={selectedMaterialId} onValueChange={setSelectedMaterialId}>
                <SelectTrigger className="bg-[#0a0a0a] border-[#333]"><SelectValue placeholder="选择物料" /></SelectTrigger>
                <SelectContent>
                  {thresholdItems.map((m) => <SelectItem key={m.materialId} value={m.materialId}>{m.materialName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">备货阈值 (%)</Label>
                <Input type="number" value={restockVal} onChange={(e) => setRestockVal(e.target.value)} placeholder={thresholdPlaceholder.restock} className="bg-[#0a0a0a] border-[#333]" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">熔断阈值 (%)</Label>
                <Input type="number" value={shutdownVal} onChange={(e) => setShutdownVal(e.target.value)} placeholder={thresholdPlaceholder.shutdown} className="bg-[#0a0a0a] border-[#333]" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground/60">
              阈值为各门店与物料的独立配置，留空表示不修改该项；批量应用将覆盖所选门店的现有设置。
            </p>
            <Button onClick={handleApply} disabled={batchApplyMutation.isPending} className="w-full">
              {batchApplyMutation.isPending ? "应用中..." : `一键应用到 ${selectedStoreIds.size} 家门店`}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ── Tab 3: Smart Replenish ────────────────────────────────────────────────────

function SmartReplenishTab() {
  const [expandedStore, setExpandedStore] = useState<string | null>(null);
  const [selectedStores, setSelectedStores] = useState<Set<string>>(new Set());
  const [editOverrides, setEditOverrides] = useState<Record<string, Record<string, number>>>({});
  const [deadlineDialogOpen, setDeadlineDialogOpen] = useState(false);
  const [pendingStores, setPendingStores] = useState<Array<{ storeId: string; materials: Array<{ materialId: string; finalQty: number }> }>>([]);

  const { data: autoMode = false } = useAutoMode();
  const { data } = useReplenishmentSuggestions();
  const setAutoModeMutation = useSetAutoMode();
  const dispatchMutation = useDispatchReplenishment();

  const orders = data?.stores ?? [];

  const getFinalQty = (storeId: string, materialId: string, apiQty: number) =>
    editOverrides[storeId]?.[materialId] ?? apiQty;

  const handleAutoModeChange = (enabled: boolean) => {
    setAutoModeMutation.mutate(enabled, {
      onError: () => toast.error("切换失败"),
    });
  };

  const toggleSelect = (id: string) => {
    const s = new Set(selectedStores);
    if (s.has(id)) s.delete(id); else s.add(id);
    setSelectedStores(s);
  };

  const handleSend = () => {
    if (selectedStores.size === 0) { toast.error("请至少勾选一家门店"); return; }
    const stores = orders
      .filter((o) => selectedStores.has(o.storeId))
      .map((o) => ({
        storeId: o.storeId,
        materials: o.materials
          .map((m) => ({ materialId: m.materialId, finalQty: getFinalQty(o.storeId, m.materialId, m.finalQty) }))
          .filter((m) => m.finalQty > 0),
      }))
      .filter((s) => s.materials.length > 0);
    setPendingStores(stores);
    setDeadlineDialogOpen(true);
  };

  const handleSendConfirm = (deadlineAt?: string) => {
    dispatchMutation.mutate(
      { stores: pendingStores.map((s) => ({ ...s, deadlineAt })) },
      {
        onSuccess: () => {
          setDeadlineDialogOpen(false);
          toast.success("已发货", { description: `共 ${selectedStores.size} 家门店` });
          setSelectedStores(new Set());
        },
        onError: (e: Error) => toast.error("发货失败", { description: e.message }),
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">模式：</span>
          <span className={`text-sm font-medium ${!autoMode ? "text-foreground" : "text-muted-foreground"}`}>Manual</span>
          <Switch checked={autoMode} onCheckedChange={handleAutoModeChange} />
          <span className={`text-sm font-medium ${autoMode ? "text-foreground" : "text-muted-foreground"}`}>Auto</span>
        </div>
        {autoMode && <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30">全自动模式已开启</Badge>}
      </div>

      {autoMode ? (
        <Card className="bg-[#121212] border-[#333]">
          <CardContent className="py-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <p className="text-foreground font-medium">全自动推配已激活</p>
            <p className="text-sm text-muted-foreground mt-1">系统将根据阈值策略自动生成整单配货并发送至总部</p>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <Card className="bg-[#121212] border-[#333]">
          <CardContent className="py-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <p className="text-foreground">所有门店库存充足，无需补货</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedStores.size === orders.length && orders.length > 0}
                onCheckedChange={() => {
                  if (selectedStores.size === orders.length) setSelectedStores(new Set());
                  else setSelectedStores(new Set(orders.map((o) => o.storeId)));
                }}
              />
              <span className="text-sm text-muted-foreground">全选 ({orders.length} 家门店触发推配)</span>
            </div>
            <Button onClick={handleSend} disabled={selectedStores.size === 0 || dispatchMutation.isPending}>
              <Truck className="w-4 h-4 mr-2" />
              {dispatchMutation.isPending ? "发送中..." : `发送至总部 (${selectedStores.size})`}
            </Button>
          </div>

          <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {orders.map((order) => {
              const isExpanded = expandedStore === order.storeId;
              return (
                <Card key={order.storeId} className="bg-[#121212] border-[#333]">
                  <div className="flex items-center gap-3 p-3 cursor-pointer hover:bg-[#1a1a1a]" onClick={() => setExpandedStore(isExpanded ? null : order.storeId)}>
                    <Checkbox
                      checked={selectedStores.has(order.storeId)}
                      onCheckedChange={() => toggleSelect(order.storeId)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 flex items-center gap-3">
                      <span className="text-foreground font-medium">{order.storeName}</span>
                      {order.urgent && <Badge variant="destructive" className="text-xs">紧急</Badge>}
                    </div>
                    <span className="text-xs text-muted-foreground">{order.materials.length} 项物料</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[#333] p-0 overflow-x-auto">
                      <table className="w-full text-sm min-w-[640px]">
                        <thead>
                          <tr className="border-b border-[#333] text-muted-foreground text-xs">
                            <th className="text-left p-3">物料</th>
                            <th className="text-right p-3 whitespace-nowrap">当前库存</th>
                            <th className="text-right p-3 whitespace-nowrap">满载容量</th>
                            <th className="text-right p-3">缺口</th>
                            <th className="text-right p-3">建议量</th>
                            <th className="text-right p-3 whitespace-nowrap">实际补货量</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.materials.map((mat) => {
                            const editVal = getFinalQty(order.storeId, mat.materialId, mat.finalQty);
                            return (
                              <tr key={mat.materialId} className="border-b border-[#222]">
                                <td className="p-3 text-foreground">{mat.materialName}</td>
                                <td className="p-3 text-right font-mono text-foreground whitespace-nowrap">{mat.currentQty.toLocaleString()} <span className="text-muted-foreground text-xs">{mat.unitUsage}</span></td>
                                <td className="p-3 text-right font-mono text-muted-foreground whitespace-nowrap">{mat.fullCapacity.toLocaleString()} <span className="text-xs">{mat.unitUsage}</span></td>
                                <td className={`p-3 text-right font-mono whitespace-nowrap ${mat.gap > 0 ? "text-yellow-400" : "text-green-400"}`}>{mat.gap > 0 ? mat.gap.toLocaleString() : "0"} <span className="text-muted-foreground text-xs">{mat.unitUsage}</span></td>
                                <td className="p-3 text-right font-mono text-primary whitespace-nowrap">{mat.suggestedQty.toLocaleString()} <span className="text-muted-foreground text-xs">{mat.unitPurchase}</span></td>
                                <td className="p-3 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <Input
                                      type="number" value={editVal}
                                      className="w-24 bg-[#0a0a0a] border-[#333] text-right font-mono"
                                      onChange={(e) => setEditOverrides((prev) => ({
                                        ...prev,
                                        [order.storeId]: { ...prev[order.storeId], [mat.materialId]: Math.max(0, Number(e.target.value)) },
                                      }))}
                                    />
                                    <span className="text-muted-foreground text-xs">{mat.unitPurchase}</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      <DeadlineDialog
        open={deadlineDialogOpen}
        onOpenChange={setDeadlineDialogOpen}
        onConfirm={handleSendConfirm}
        loading={dispatchMutation.isPending}
      />
    </div>
  );
}

// ── Tab 4: Merchant Requests ──────────────────────────────────────────────────

function MerchantRequestsTab() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingApproval, setEditingApproval] = useState<Record<string, Record<string, number>>>({});
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [shipDialogOpen, setShipDialogOpen] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);

  const { data: requests = [] } = useMerchantRequests();
  const { data: detail, isLoading: detailLoading } = useMerchantRequestDetail(expandedId);
  const approveMutation = useApproveMerchantRequest();
  const rejectMutation = useRejectMerchantRequest();
  const shipMutation = useShipMerchantRequest();
  const receiveMutation = useReceiveMerchantRequest();
  const exportMutation = useExportMerchantRequests();

  const getApprovedQty = (reqId: string, materialId: string, defaultQty: number) =>
    editingApproval[reqId]?.[materialId] ?? defaultQty;

  const handleApprove = (req: MerchantRequest) => {
    const items = detail?.items;
    if (!items?.length) {
      toast.warning("请先展开查看明细后再批准");
      return;
    }
    approveMutation.mutate(
      {
        requestId: req.id,
        items: items.map((item) => ({
          materialId: item.materialId,
          approvedQty: getApprovedQty(req.id, item.materialId, item.approvedQty ?? item.requestQty),
        })),
      },
      {
        onSuccess: () => toast.success("已批准 — 已生成出库任务"),
        onError: () => toast.error("操作失败"),
      }
    );
  };

  const filteredRequests = statusFilter === "all" ? requests : requests.filter((r) => r.status === statusFilter);
  const statusCounts: Record<string, number> = { all: requests.length };
  Object.keys(reqStatusMap).forEach((st) => { statusCounts[st] = requests.filter((r) => r.status === st).length; });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex gap-2 text-xs flex-wrap">
          <Badge variant="outline" className={`cursor-pointer ${statusFilter === "all" ? "bg-foreground/20 text-foreground border-foreground/30" : "border-[#333] text-muted-foreground"}`} onClick={() => setStatusFilter("all")}>
            全部 {statusCounts.all}
          </Badge>
          {Object.entries(reqStatusMap).map(([st, { label, cls }]) => (
            <Badge key={st} variant="outline"
              className={`cursor-pointer ${statusFilter === st ? cls : "border-[#333] text-muted-foreground"}`}
              onClick={() => setStatusFilter(statusFilter === st ? "all" : st)}
            >
              {label} {statusCounts[st] || 0}
            </Badge>
          ))}
        </div>
        <Button variant="outline" size="sm" className="border-[#333]" onClick={() => exportMutation.mutate(undefined, { onSuccess: () => toast.success("已导出"), onError: () => toast.error("导出失败") })}>
          <Download className="w-4 h-4 mr-1" />导出 Excel
        </Button>
      </div>

      <div className="space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
        {filteredRequests.map((req) => {
          const isExpanded = expandedId === req.id;
          const expandedDetail = isExpanded ? detail : undefined;
          return (
            <Card key={req.id} className="bg-[#121212] border-[#333]">
              <div className="flex items-center gap-3 p-3 cursor-pointer hover:bg-[#1a1a1a]" onClick={() => setExpandedId(isExpanded ? null : req.id)}>
                <Package className="w-4 h-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono text-foreground text-sm"
                      title={req.id}
                    >
                      {/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(req.id) ? req.id.slice(0, 8) + "…" : req.id}
                    </span>
                    <span className="text-foreground text-sm font-medium">{req.storeName}</span>
                    {expandedDetail?.logisticsNo && <span className="text-xs text-muted-foreground">物流: {expandedDetail.logisticsNo}</span>}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>{req.materialCount ?? 0} 种物料</span>
                    <span>{req.reason}</span>
                    {expandedDetail?.createdAt && <span>{new Date(expandedDetail.createdAt).toLocaleString("zh-CN")}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {req.status === "pending" && (
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="outline" className="h-7 text-xs border-green-500/30 text-green-400 hover:bg-green-500/20" onClick={() => handleApprove(req)}>批准</Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/30 text-red-400 hover:bg-red-500/20" onClick={() => rejectMutation.mutate({ requestId: req.id }, { onSuccess: () => toast.success("已拒绝"), onError: () => toast.error("操作失败") })}>拒绝</Button>
                    </div>
                  )}
                  {req.status === "pending_shipment" && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); setPendingRequestId(req.id); setShipDialogOpen(true); }}>确认发货</Button>
                  )}
                  {req.status === "in_transit" && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); receiveMutation.mutate(req.id, { onSuccess: () => toast.success("已确认收货"), onError: () => toast.error("操作失败") }); }}>确认收货</Button>
                  )}
                  {req.status !== "pending" && reqStatusMap[req.status] && (
                    <Badge variant="outline" className={reqStatusMap[req.status].cls + " text-xs"}>{reqStatusMap[req.status].label}</Badge>
                  )}
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-[#333] p-0 overflow-x-auto">
                  {detailLoading ? (
                    <p className="text-center text-muted-foreground text-sm py-6">加载中...</p>
                  ) : expandedDetail?.items ? (
                    <table className="w-full text-sm min-w-[640px]">
                      <thead>
                        <tr className="border-b border-[#333] text-muted-foreground text-xs">
                          <th className="text-left p-3">物料</th>
                          <th className="text-right p-3 whitespace-nowrap">要货量</th>
                          <th className="text-right p-3 whitespace-nowrap">系统理论库存</th>
                          <th className="text-center p-3 whitespace-nowrap">风控</th>
                          <th className="text-right p-3 whitespace-nowrap">{req.status === "pending" ? "批准量 (可修改)" : "批准量"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expandedDetail.items.map((item) => {
                          const editVal = getApprovedQty(req.id, item.materialId, item.approvedQty ?? item.requestQty);
                          return (
                            <tr key={item.materialId} className="border-b border-[#222]">
                              <td className="p-3 text-foreground">{item.materialName}</td>
                              <td className="p-3 text-right font-mono text-primary font-bold whitespace-nowrap">{item.requestQty.toLocaleString()} <span className="text-muted-foreground text-xs font-normal">{item.unitPurchase}</span></td>
                              <td className="p-3 text-right font-mono text-muted-foreground whitespace-nowrap">{item.theoreticalQty?.toLocaleString() ?? "-"}{item.theoreticalQty != null && item.unitUsage ? <span className="text-xs ml-1">{item.unitUsage}</span> : null}</td>
                              <td className="p-3 text-center whitespace-nowrap">
                                {item.stockpileSuspicion ? (
                                  <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs">
                                    <AlertTriangle className="w-3 h-3 mr-1" />囤货嫌疑
                                  </Badge>
                                ) : <span className="text-green-400 text-xs">正常</span>}
                              </td>
                              <td className="p-3 text-right">
                                {req.status === "pending" ? (
                                  <div className="flex items-center justify-end gap-1">
                                    <Input
                                      type="number" value={editVal}
                                      className="w-24 bg-[#0a0a0a] border-[#333] text-right font-mono"
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) => setEditingApproval((prev) => ({
                                        ...prev,
                                        [req.id]: { ...prev[req.id], [item.materialId]: Math.max(0, Number(e.target.value)) },
                                      }))}
                                    />
                                    <span className="text-muted-foreground text-xs">{item.unitPurchase}</span>
                                  </div>
                                ) : (
                                  <span className="font-mono text-foreground">{(item.approvedQty ?? 0).toLocaleString()} <span className="text-muted-foreground text-xs font-normal">{item.unitPurchase}</span></span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-center text-muted-foreground text-sm py-6">暂无明细数据</p>
                  )}
                </div>
              )}
            </Card>
          );
        })}
        {filteredRequests.length === 0 && (
          <Card className="bg-[#121212] border-[#333]">
            <CardContent className="py-8 text-center text-muted-foreground">
              {statusFilter === "all" ? "暂无商家要货申请" : `暂无「${reqStatusMap[statusFilter]?.label}」状态的记录`}
            </CardContent>
          </Card>
        )}
      </div>

      <DeadlineDialog
        open={shipDialogOpen}
        onOpenChange={setShipDialogOpen}
        onConfirm={(deadlineAt) => {
          if (!pendingRequestId) return;
          shipMutation.mutate(
            { requestId: pendingRequestId, deadlineAt },
            {
              onSuccess: () => { setShipDialogOpen(false); toast.success("已确认发货"); },
              onError: (e: Error) => {
                if (isApiError(e) && e.code === ERROR_CODES.HQ_INVENTORY_INSUFFICIENT) {
                  toast.error("总仓库存不足，请先采购入库");
                } else {
                  toast.error("操作失败", { description: e.message });
                }
              },
            }
          );
        }}
        loading={shipMutation.isPending}
      />
    </div>
  );
}

// ── Compensation Dialog (inline trigger inside Audit) ─────────────────────────

function CompensateDialog({
  stocktakeId,
  materialName,
  unitUsage,
  excessLoss,
  unitCost,
}: {
  stocktakeId: string;
  materialName: string;
  unitUsage: string;
  excessLoss: number;
  unitCost?: number;
}) {
  const [open, setOpen] = useState(false);
  const suggested = unitCost && unitCost > 0 ? (unitCost * excessLoss).toFixed(2) : "";
  const [amount, setAmount] = useState(suggested);
  const [reason, setReason] = useState<CompensationReason>("stocktake_loss");
  const [remark, setRemark] = useState("");

  const createMutation = useCreateCompensation();

  const handleSubmit = () => {
    const amt = Number(amount);
    if (!amount || isNaN(amt) || amt <= 0) {
      toast.error("赔偿金额必须大于 0");
      return;
    }
    createMutation.mutate(
      {
        stocktakeId,
        amount: amt.toFixed(2),
        reason,
        remark: remark.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("赔偿单已生成");
          setOpen(false);
          setRemark("");
        },
        onError: (e: Error) => toast.error(e.message || "生成失败"),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => {
      setOpen(v);
      if (v) {
        setAmount(suggested);
        setReason("stocktake_loss");
        setRemark("");
      }
    }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10">
          <Receipt className="w-3 h-3 mr-1" />生成赔偿单
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border sm:max-w-md">
        <DialogHeader>
          <DialogTitle>生成赔偿单 — {materialName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="text-xs text-muted-foreground bg-[#1a1a1a] border border-[#333] rounded p-2 space-y-0.5">
            <div>超额损耗：<span className="font-mono text-red-400">{excessLoss.toFixed(1)} {unitUsage}</span></div>
            {unitCost && unitCost > 0 && (
              <div>参考单价：<span className="font-mono">¥{unitCost.toFixed(4)}/{unitUsage}</span></div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">赔偿金额 (¥) *</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bg-background border-border font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">原因 *</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as CompensationReason)}>
              <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="stocktake_loss">盘点亏损</SelectItem>
                <SelectItem value="damaged">物料损坏</SelectItem>
                <SelectItem value="other">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">备注</Label>
            <Textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="可选,说明赔偿背景或附加沟通记录"
              className="bg-background border-border resize-none"
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} className="border-[#333]">取消</Button>
          <Button onClick={handleSubmit} disabled={createMutation.isPending}>
            {createMutation.isPending ? "生成中..." : "确认生成"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Tab 5: Audit ──────────────────────────────────────────────────────────────

function AuditTab() {
  const { activeStores } = useStores();
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [storeOpen, setStoreOpen] = useState(false);
  const [actualValues, setActualValues] = useState<Record<string, string>>({});

  const { data: stocktakeItems = [] } = useStoreStocktake(selectedStoreId || null);
  const confirmMutation = useConfirmStocktake();
  const exportMutation = useExportStocktake();

  const selectedStoreName = activeStores.find((s) => s.id === selectedStoreId)?.name;

  const handleConfirm = () => {
    if (!selectedStoreId) return;
    const items = stocktakeItems.map((item) => ({
      materialId: item.materialId,
      actualQty: actualValues[item.materialId] !== undefined ? Number(actualValues[item.materialId]) : (item.actualQty ?? 0),
    }));
    confirmMutation.mutate(
      { storeId: selectedStoreId, items },
      {
        onSuccess: () => {
          setActualValues({});
          toast.success("盘点已确认，库存已校准为实测值");
        },
        onError: () => toast.error("提交失败"),
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Popover open={storeOpen} onOpenChange={setStoreOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-64 justify-between bg-[#0a0a0a] border-[#333] text-left font-normal">
              <span className={selectedStoreName ? "text-foreground" : "text-muted-foreground"}>
                {selectedStoreName ?? "选择门店"}
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0 bg-[#0a0a0a] border-[#333]" align="start">
            <Command className="bg-transparent">
              <CommandInput placeholder="搜索门店名称..." className="border-b border-[#333]" />
              <CommandList>
                <CommandEmpty className="py-4 text-center text-sm text-muted-foreground">未找到门店</CommandEmpty>
                <CommandGroup>
                  {activeStores.map((s) => (
                    <CommandItem
                      key={s.id}
                      value={s.name}
                      onSelect={() => {
                        setSelectedStoreId(s.id);
                        setActualValues({});
                        setStoreOpen(false);
                      }}
                      className="cursor-pointer text-foreground hover:bg-[#1a1a1a]"
                    >
                      {s.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {selectedStoreId && (
          <Button variant="outline" size="sm" onClick={() => exportMutation.mutate(selectedStoreId, { onSuccess: () => toast.success("已导出"), onError: () => toast.error("导出失败") })} className="border-[#333]">
            <Download className="w-4 h-4 mr-1" />导出 Excel
          </Button>
        )}
      </div>

      {stocktakeItems.length > 0 && (
        <Card className="bg-[#121212] border-[#333]">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[900px]">
              <thead>
                <tr className="border-b border-[#333] text-muted-foreground text-xs">
                  <th className="text-left p-3">物料</th>
                  <th className="text-right p-3">系统理论值</th>
                  <th className="text-right p-3">实测值 (输入)</th>
                  <th className="text-right p-3">差异</th>
                  <th className="text-right p-3">允许损耗<br /><span className="font-normal opacity-60">理论×2%</span></th>
                  <th className="text-right p-3">超额损耗</th>
                  <th className="text-right p-3 text-red-400">需赔偿量<br /><span className="font-normal opacity-60 text-muted-foreground">差量 − 允许损耗</span></th>
                  <th className="text-center p-3">操作</th>
                </tr>
              </thead>
              <tbody>
                {stocktakeItems.map((item) => {
                  const hasInput = actualValues[item.materialId] !== undefined;
                  const actual = hasInput
                    ? Number(actualValues[item.materialId])
                    : (item.actualQty ?? null);
                  const hasActual = actual !== null && !isNaN(actual as number);
                  const diff = hasActual ? (actual as number) - item.theoreticalQty : null;
                  const excessLoss = diff !== null && diff < 0 ? Math.max(Math.abs(diff) - item.allowedLoss, 0) : 0;
                  return (
                    <tr key={item.materialId} className="border-b border-[#222]">
                      <td className="p-3 text-foreground whitespace-nowrap">{item.materialName} ({item.unitUsage})</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">{item.theoreticalQty.toLocaleString()}</td>
                      <td className="p-3 text-right">
                        <Input
                          type="number"
                          value={actualValues[item.materialId] ?? ""}
                          onChange={(e) => setActualValues({ ...actualValues, [item.materialId]: e.target.value })}
                          placeholder={item.actualQty != null ? String(item.actualQty) : "请输入"}
                          className="w-28 ml-auto bg-[#0a0a0a] border-[#333] text-right font-mono"
                        />
                      </td>
                      <td className={`p-3 text-right font-mono font-bold ${diff === null ? "text-muted-foreground" : diff < 0 ? "text-red-400" : diff > 0 ? "text-green-400" : "text-muted-foreground"}`}>
                        {diff === null ? "—" : `${diff >= 0 ? "+" : ""}${diff.toLocaleString()}`}
                      </td>
                      <td className={`p-3 text-right font-mono text-muted-foreground`}>{item.allowedLoss.toFixed(1)}</td>
                      <td className={`p-3 text-right font-mono font-bold ${excessLoss > 0 ? "text-red-400" : "text-muted-foreground"}`}>
                        {excessLoss > 0 ? `-${excessLoss.toFixed(1)}` : "0"}
                      </td>
                      <td className={`p-3 text-right font-mono font-bold ${excessLoss > 0 ? "text-red-400 bg-red-500/5" : "text-muted-foreground"}`}>
                        {excessLoss > 0 ? (
                          <span title={`超额损耗 ${excessLoss.toFixed(1)} ${item.unitUsage} 需赔偿`}>
                            {excessLoss.toFixed(1)} {item.unitUsage}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="p-3 text-center">
                        {excessLoss > 0 && item.stocktakeId ? (
                          <CompensateDialog
                            stocktakeId={item.stocktakeId}
                            materialName={item.materialName}
                            unitUsage={item.unitUsage}
                            excessLoss={excessLoss}
                          />
                        ) : (
                          <span className="text-muted-foreground/40 text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedStoreId && (
        <div className="flex justify-end">
          <Button onClick={handleConfirm} disabled={confirmMutation.isPending}>
            <ClipboardCheck className="w-4 h-4 mr-2" />
            {confirmMutation.isPending ? "提交中..." : "确认盘点 — 校准库存"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SupplyStoreInventory() {
  const { data: dosData } = useDosSnapshot();
  const { data: requests = [] } = useMerchantRequests();

  const replenishCount = dosData?.stores.filter((s) => s.status !== "safe").length ?? 0;
  const pendingRequestCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="h-full space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Store className="w-5 h-5 text-primary" />
        <h1 className="text-xl font-bold text-foreground">门店库存管理</h1>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="bg-[#121212] border border-[#333] overflow-visible">
          <TabsTrigger value="dashboard"><BarChart3 className="w-4 h-4 mr-1.5" />监控看板</TabsTrigger>
          <TabsTrigger value="strategy"><Settings2 className="w-4 h-4 mr-1.5" />策略配置</TabsTrigger>
          <TabsTrigger value="replenish" className="relative overflow-visible">
            <Truck className="w-4 h-4 mr-1.5" />智能推配
            {replenishCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                {replenishCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="requests" className="relative overflow-visible">
            <ShoppingCart className="w-4 h-4 mr-1.5" />商家要货
            {pendingRequestCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[18px] h-[18px] rounded-full bg-blue-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                {pendingRequestCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="audit"><ClipboardCheck className="w-4 h-4 mr-1.5" />盘点审计</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard"><DashboardTab /></TabsContent>
        <TabsContent value="strategy"><StrategyTab /></TabsContent>
        <TabsContent value="replenish"><SmartReplenishTab /></TabsContent>
        <TabsContent value="requests"><MerchantRequestsTab /></TabsContent>
        <TabsContent value="audit"><AuditTab /></TabsContent>
      </Tabs>
    </div>
  );
}
