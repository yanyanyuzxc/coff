import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Trash2, UserPlus, RotateCcw, ShoppingBag, TrendingUp, Clock, CheckCircle2, Phone, Send, Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  StoreData,
  useStoreAccounts,
  useCreateStoreAccount,
  useToggleAccountEnabled,
  useResetAccountPassword,
  useStoreLoginLogs,
  useStoreDailySummary,
} from "@/hooks/use-stores";
import { PrinterTab } from "@/components/merchants/PrinterTab";
import { toast } from "@/hooks/use-toast";

const roleLabels: Record<string, string> = {
  merchant: "店主",
  staff: "店员",
};

function formatChange(change: number | undefined) {
  if (change === undefined) return null;
  const sign = change >= 0 ? "↑" : "↓";
  const color = change >= 0 ? "text-green-500" : "text-red-500";
  return <p className={`text-xs mt-1 ${color}`}>{sign} {Math.abs(change).toFixed(1)}% vs 昨日</p>;
}

function AccountsTab({ storeId }: { storeId: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPhone, setNewPhone] = useState("");

  const { data: accounts = [], isLoading } = useStoreAccounts(storeId);
  const { data: logsData, isLoading: logsLoading } = useStoreLoginLogs(storeId);
  const createAccount = useCreateStoreAccount();
  const toggleEnabled = useToggleAccountEnabled();
  const resetPassword = useResetAccountPassword();

  const logs = logsData?.items ?? [];

  const handleCreate = () => {
    if (!/^1\d{10}$/.test(newPhone)) {
      toast({ title: "请输入合法的11位手机号", variant: "destructive" });
      return;
    }
    createAccount.mutate(
      { storeId, phone: newPhone },
      {
        onSuccess: () => {
          toast({ title: "店主账号创建成功", description: `密码设置短信已发送至 ${newPhone}` });
          setDialogOpen(false);
          setNewPhone("");
        },
        onError: (err: Error) => {
          toast({ title: "创建失败", description: err.message, variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">管理该门店下的店主与店员账号</p>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <UserPlus className="w-4 h-4 mr-2" />
          创建店主
        </Button>
      </div>

      <div className="border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="text-xs">账号名（手机号）</TableHead>
              <TableHead className="text-xs">角色</TableHead>
              <TableHead className="text-xs">状态</TableHead>
              <TableHead className="text-xs text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">加载中…</TableCell>
              </TableRow>
            ) : accounts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">暂无账号</TableCell>
              </TableRow>
            ) : (
              accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className="font-mono text-sm">{account.phone}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        account.role === "merchant"
                          ? "bg-primary/20 text-primary border-primary/30 text-xs"
                          : "bg-muted text-muted-foreground border-border text-xs"
                      }
                    >
                      {roleLabels[account.role] || account.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={account.enabled}
                      onCheckedChange={(checked) =>
                        toggleEnabled.mutate(
                          { storeId, accountId: account.id, enabled: checked },
                          { onError: () => toast({ title: "操作失败", variant: "destructive" }) },
                        )
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                      onClick={() =>
                        resetPassword.mutate(
                          { storeId, accountId: account.id },
                          {
                            onSuccess: () => toast({ title: "密码已重置，短信已发送" }),
                            onError: () => toast({ title: "重置失败", variant: "destructive" }),
                          },
                        )
                      }
                      disabled={resetPassword.isPending}
                    >
                      <RotateCcw className="w-3 h-3 mr-1" />
                      重置密码
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </div>
      </div>

      <div className="pt-4 border-t border-border">
        <p className="text-sm font-medium mb-3">登录日志</p>
        <div className="border border-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-xs">时间</TableHead>
                <TableHead className="text-xs">账号</TableHead>
                <TableHead className="text-xs">IP</TableHead>
                <TableHead className="text-xs">结果</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logsLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">加载中…</TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-6">暂无日志</TableCell>
                </TableRow>
              ) : (
                logs.map((log, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{log.time}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{log.account}</TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{log.ip}</TableCell>
                    <TableCell>
                      <Badge
                        variant={log.result === "成功" ? "default" : "destructive"}
                        className={log.result === "成功" ? "bg-green-500/20 text-green-500 text-xs" : "text-xs"}
                      >
                        {log.result}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-primary" />
              创建店主账号
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>手机号（11位）</Label>
              <Input
                placeholder="请输入店主手机号"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
                maxLength={11}
                className="font-mono tracking-wider"
              />
            </div>
            <div className="space-y-2">
              <Label>角色</Label>
              <Input value="店主" readOnly className="bg-muted text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">
              <Send className="w-3 h-3 inline mr-1" />
              创建成功后，系统将自动向该手机号发送密码设置短信。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleCreate} disabled={createAccount.isPending || newPhone.length !== 11}>
              {createAccount.isPending ? "创建中…" : "确认创建"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StoreDailySummaryTab({ storeId, onOpenChange, storeName }: {
  storeId: string;
  onOpenChange: (open: boolean) => void;
  storeName: string;
}) {
  const navigate = useNavigate();
  const { data: summary, isLoading } = useStoreDailySummary(storeId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-lg bg-muted/30 border border-border">
          <div className="flex items-center gap-2 mb-2">
            <ShoppingBag className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">今日订单</span>
          </div>
          <p className="text-2xl font-bold font-mono">{summary?.todayOrders ?? "—"}</p>
          {formatChange(summary?.todayOrdersChange)}
        </div>
        <div className="p-4 rounded-lg bg-muted/30 border border-border">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-xs text-muted-foreground">今日营收</span>
          </div>
          <p className="text-2xl font-bold font-mono">
            {summary?.todayRevenue !== undefined ? `¥${summary.todayRevenue.toLocaleString()}` : "—"}
          </p>
          {formatChange(summary?.todayRevenueChange)}
        </div>
        <div className="p-4 rounded-lg bg-muted/30 border border-border">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-yellow-500" />
            <span className="text-xs text-muted-foreground">平均出餐时间</span>
          </div>
          <p className="text-2xl font-bold font-mono">
            {summary?.avgServingTime !== undefined
              ? <>{summary.avgServingTime.toFixed(1)}<span className="text-sm">分钟</span></>
              : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">目标: 5分钟</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/30 border border-border">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-muted-foreground">完成率</span>
          </div>
          <p className="text-2xl font-bold font-mono">
            {summary?.completionRate !== undefined
              ? <>{(summary.completionRate * 100).toFixed(1)}<span className="text-sm">%</span></>
              : "—"}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-primary hover:text-primary"
          onClick={() => {
            onOpenChange(false);
            navigate(`/orders?store_id=${storeId}&store_name=${encodeURIComponent(storeName)}`);
          }}
        >
          查看全部订单 →
        </Button>
      </div>
    </div>
  );
}

interface StoreDetailDrawerProps {
  store: StoreData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (store: StoreData) => void;
  onDelete: (id: string) => void;
  onStatusChange: (storeId: string, status: string) => void;
}

const STATUS_BADGE: Record<string, React.ReactNode> = {
  active: <Badge className="bg-green-500/20 text-green-500 border-green-500/30">营业中</Badge>,
  inactive: <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">暂停营业</Badge>,
  renovating: <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/30">装修中</Badge>,
};

export function StoreDetailDrawer({
  store,
  open,
  onOpenChange,
  onSave,
  onDelete,
  onStatusChange,
}: StoreDetailDrawerProps) {
  const [formData, setFormData] = useState<StoreData | null>(null);
  // Track which tabs have been visited to lazily mount their data-fetching children
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(new Set(["basic"]));

  useEffect(() => {
    if (store) {
      setFormData(store);
      setVisitedTabs(new Set(["basic"]));
    }
  }, [store]);

  const handleTabChange = (tab: string) => {
    setVisitedTabs((prev) => new Set([...prev, tab]));
  };

  const handleCopyId = () => {
    if (formData?.id) {
      navigator.clipboard.writeText(formData.id);
      toast({ title: "已复制门店ID" });
    }
  };

  if (!formData) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[600px] max-w-[92vw] sm:max-w-[600px] bg-card border-border overflow-y-auto">
        <SheetHeader className="mb-6">
          <div className="flex items-center gap-3">
            <SheetTitle className="text-xl">{formData.name}</SheetTitle>
            {STATUS_BADGE[formData.status]}
          </div>
        </SheetHeader>

        <Tabs defaultValue="basic" className="w-full" onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-6 mb-6 [&>button]:px-1.5 [&>button]:text-[13px] [&>button]:whitespace-nowrap">
            <TabsTrigger value="basic">基础信息</TabsTrigger>
            <TabsTrigger value="details">门店详情</TabsTrigger>
            <TabsTrigger value="orders">订单统计</TabsTrigger>
            <TabsTrigger value="status">营业状态</TabsTrigger>
            <TabsTrigger value="accounts">账号管理</TabsTrigger>
            <TabsTrigger value="printer">打印机</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="space-y-2">
              <Label>门店名称</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>门店 ID</Label>
              <div className="flex gap-2">
                <Input value={formData.id} readOnly className="font-mono bg-muted text-xs" />
                <Button variant="outline" size="icon" onClick={handleCopyId}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>详细地址</Label>
              <Textarea
                value={formData.address || ""}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>联系电话</Label>
                <Input
                  value={formData.contactPhone || ""}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>主理咖啡师</Label>
                <Input
                  value={formData.headBarista || ""}
                  onChange={(e) => setFormData({ ...formData, headBarista: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>经度</Label>
                <Input
                  type="number"
                  step="0.000001"
                  value={formData.longitude || 0}
                  onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>纬度</Label>
                <Input
                  type="number"
                  step="0.000001"
                  value={formData.latitude || 0}
                  onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button className="flex-1" onClick={() => onSave(formData)}>
                保存修改
              </Button>
              <Button variant="destructive" onClick={() => onDelete(formData.id)}>
                <Trash2 className="w-4 h-4 mr-2" />
                删除门店
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="details" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>咖啡机型号</Label>
                <Input
                  value={formData.coffeeMachineModel || ""}
                  onChange={(e) => setFormData({ ...formData, coffeeMachineModel: e.target.value })}
                  placeholder="如: La Marzocco Linea PB"
                />
              </div>
              <div className="space-y-2">
                <Label>磨豆机型号</Label>
                <Input
                  value={formData.grinderModel || ""}
                  onChange={(e) => setFormData({ ...formData, grinderModel: e.target.value })}
                  placeholder="如: Mahlkönig EK43"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>当前在用咖啡豆</Label>
              <Textarea
                value={formData.coffeeBeanInfo || ""}
                onChange={(e) => setFormData({ ...formData, coffeeBeanInfo: e.target.value })}
                rows={2}
                maxLength={120}
                placeholder="云南保山·中度烘焙·焦糖+柑橘"
              />
              <p className="text-xs text-muted-foreground">产地 / 烘焙度 / 风味，建议 50~100 字内，用户端订单详情会展示</p>
            </div>

            <div className="space-y-2">
              <Label>门店简介</Label>
              <Textarea
                value={formData.storeDescription || ""}
                onChange={(e) => setFormData({ ...formData, storeDescription: e.target.value })}
                rows={4}
                placeholder="介绍门店的特色、环境、历史等..."
              />
            </div>

            <div className="space-y-2">
              <Label>店家寄语</Label>
              <Textarea
                value={formData.storeMessage || ""}
                onChange={(e) => setFormData({ ...formData, storeMessage: e.target.value })}
                rows={3}
                placeholder="想对顾客说的话..."
              />
            </div>

            <Button className="w-full" onClick={() => onSave(formData)}>
              保存详情
            </Button>
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            {visitedTabs.has("orders") && (
              <StoreDailySummaryTab
                storeId={formData.id}
                onOpenChange={onOpenChange}
                storeName={formData.name}
              />
            )}
          </TabsContent>

          <TabsContent value="status" className="space-y-4">
            <RadioGroup
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value })}
              className="space-y-3"
            >
              {[
                { value: "active", icon: "🟢", label: "正常营业", desc: "允许接单，正常运营", border: "hover:border-green-500/50" },
                { value: "inactive", icon: "⚪", label: "暂停营业", desc: "临时停止接单", border: "hover:border-gray-500/50" },
                { value: "renovating", icon: "🟡", label: "装修中", desc: "门店装修或升级改造", border: "hover:border-yellow-500/50" },
              ].map(({ value, icon, label, desc, border }) => (
                <div key={value} className={`flex items-center space-x-3 p-4 rounded-lg border border-border bg-muted/30 ${border} transition-colors`}>
                  <RadioGroupItem value={value} id={value} />
                  <Label htmlFor={value} className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <span>{icon}</span>
                      <span className="font-medium">{label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{desc}</p>
                  </Label>
                </div>
              ))}
            </RadioGroup>

            <Button className="w-full mt-4" onClick={() => onStatusChange(formData.id, formData.status)}>
              保存状态
            </Button>
          </TabsContent>

          <TabsContent value="accounts">
            {visitedTabs.has("accounts") && <AccountsTab storeId={formData.id} />}
          </TabsContent>

          <TabsContent value="printer">
            {visitedTabs.has("printer") && (
              <PrinterTab storeId={formData.id} storeName={formData.name} />
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
